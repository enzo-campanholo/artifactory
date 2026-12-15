import { brotliDecompressSync } from "node:zlib";

// The tags WOFF2 abbreviates to an index in its table directory, in the order of its spec.
const knownTags = [
  "cmap", "head", "hhea", "hmtx", "maxp", "name", "OS/2", "post", "cvt ", "fpgm", "glyf", "loca",
  "prep", "CFF ", "VORG", "EBDT", "EBLC", "gasp", "hdmx", "kern", "LTSH", "PCLT", "VDMX", "vhea",
  "vmtx", "BASE", "GDEF", "GPOS", "GSUB", "EBSC", "JSTF", "MATH", "CBDT", "CBLC", "COLR", "CPAL",
  "SVG ", "sbix", "acnt", "avar", "bdat", "bloc", "bsln", "cvar", "fdsc", "feat", "fmtx", "fvar",
  "gvar", "hsty", "just", "lcar", "mort", "morx", "opbd", "prop", "trak", "Zapf", "Silf", "Glat",
  "Gloc", "Feat", "Sill",
]; // prettier-ignore

// The code points a WOFF2 font maps to a glyph, read from its `cmap`'s Unicode subtable.
export function fontCharacters(woff2: Buffer): Set<number> {
  const cmap = woff2Tables(woff2, ["cmap"]).get("cmap");
  if (cmap === undefined) throw new Error("a WOFF2 font without a cmap");
  return new Set(cmapGlyphs(cmap).keys());
}

// Every code point whose glyph has MATH vertical or horizontal size variants/constructions, or is
// marked as an extended shape. MathML reads those from the first font of `--font-math` only.
export function mathVariantCharacters(woff2: Buffer): Set<number> {
  const tables = woff2Tables(woff2, ["cmap", "MATH"]);
  const cmap = tables.get("cmap");
  const math = tables.get("MATH");
  if (cmap === undefined) throw new Error("a WOFF2 font without a cmap");
  if (math === undefined) throw new Error("a WOFF2 font without a MATH table");

  const glyphInfo = math.readUInt16BE(6);
  const variants = math.readUInt16BE(8);
  const covered = new Set<number>();
  const addCoverage = (base: number, fieldOffset: number) => {
    if (base === 0) return;
    const relative = math.readUInt16BE(base + fieldOffset);
    if (relative === 0) return;
    for (const glyph of coverageGlyphs(math, base + relative)) covered.add(glyph);
  };
  addCoverage(glyphInfo, 4);
  addCoverage(variants, 2);
  addCoverage(variants, 4);

  const characters = new Set<number>();
  for (const [code, glyph] of cmapGlyphs(cmap)) {
    if (covered.has(glyph)) characters.add(code);
  }
  return characters;
}

function woff2Tables(woff2: Buffer, wanted: readonly string[]): Map<string, Buffer> {
  if (woff2.toString("latin1", 0, 4) !== "wOF2") throw new Error("not a WOFF2 font");
  const tableCount = woff2.readUInt16BE(12);
  let offset = 48;
  const base128 = () => {
    let value = 0;
    for (let byte = 0; byte < 5; byte += 1) {
      const next = woff2.readUInt8(offset);
      offset += 1;
      value = value * 128 + (next & 0x7f);
      if ((next & 0x80) === 0) return value;
    }
    throw new Error("a WOFF2 length longer than five bytes");
  };
  const wantedSet = new Set(wanted);
  // The decompressed stream holds the tables one after another, in the directory's order.
  let start = 0;
  const located = new Map<string, { start: number; length: number }>();
  for (let table = 0; table < tableCount; table += 1) {
    const flags = woff2.readUInt8(offset);
    offset += 1;
    let tag = knownTags[flags & 0x3f];
    if ((flags & 0x3f) === 0x3f) {
      tag = woff2.toString("latin1", offset, offset + 4);
      offset += 4;
    }
    const version = flags >> 6;
    const length = base128();
    const transformed = tag === "glyf" || tag === "loca" ? version === 0 : version !== 0;
    const stored = transformed ? base128() : length;
    if (tag !== undefined && wantedSet.has(tag)) located.set(tag, { start, length: stored });
    start += stored;
  }
  const stream = brotliDecompressSync(woff2.subarray(offset));
  const result = new Map<string, Buffer>();
  for (const [tag, range] of located) {
    result.set(tag, stream.subarray(range.start, range.start + range.length));
  }
  return result;
}

function coverageGlyphs(table: Buffer, at: number): number[] {
  const format = table.readUInt16BE(at);
  if (format === 1) {
    const count = table.readUInt16BE(at + 2);
    return Array.from({ length: count }, (_, index) => table.readUInt16BE(at + 4 + index * 2));
  }
  if (format === 2) {
    const count = table.readUInt16BE(at + 2);
    const glyphs: number[] = [];
    for (let index = 0; index < count; index += 1) {
      const first = table.readUInt16BE(at + 4 + index * 6);
      const last = table.readUInt16BE(at + 6 + index * 6);
      for (let glyph = first; glyph <= last; glyph += 1) glyphs.push(glyph);
    }
    return glyphs;
  }
  throw new Error(`unsupported OpenType Coverage format ${String(format)}`);
}

function cmapGlyphs(cmap: Buffer): Map<number, number> {
  const records = Array.from({ length: cmap.readUInt16BE(2) }, (_, index) => ({
    platform: cmap.readUInt16BE(4 + index * 8),
    encoding: cmap.readUInt16BE(6 + index * 8),
    offset: cmap.readUInt32BE(8 + index * 8),
  }));
  const unicode = (platform: number, encodings: number[]) =>
    records.find((record) => record.platform === platform && encodings.includes(record.encoding));
  const full = unicode(3, [10]) ?? unicode(0, [4, 6]);
  if (full !== undefined && cmap.readUInt16BE(full.offset) === 12)
    return format12(cmap, full.offset);
  const basic = unicode(3, [1]) ?? unicode(0, [3, 2, 1, 0]);
  if (basic !== undefined && cmap.readUInt16BE(basic.offset) === 4)
    return format4(cmap, basic.offset);
  throw new Error("a cmap without a Unicode subtable of format 4 or 12");
}

function format12(cmap: Buffer, at: number): Map<number, number> {
  const glyphs = new Map<number, number>();
  const groups = cmap.readUInt32BE(at + 12);
  for (let group = 0; group < groups; group += 1) {
    const first = cmap.readUInt32BE(at + 16 + group * 12);
    const last = cmap.readUInt32BE(at + 20 + group * 12);
    const startGlyph = cmap.readUInt32BE(at + 24 + group * 12);
    for (let code = first; code <= last; code += 1) {
      const glyph = startGlyph + code - first;
      if (glyph !== 0) glyphs.set(code, glyph);
    }
  }
  return glyphs;
}

function format4(cmap: Buffer, at: number): Map<number, number> {
  const glyphs = new Map<number, number>();
  const segments = cmap.readUInt16BE(at + 6) / 2;
  const ends = at + 14;
  const starts = ends + segments * 2 + 2;
  const deltas = starts + segments * 2;
  const rangeOffsets = deltas + segments * 2;
  for (let segment = 0; segment < segments; segment += 1) {
    const first = cmap.readUInt16BE(starts + segment * 2);
    const last = cmap.readUInt16BE(ends + segment * 2);
    const delta = cmap.readInt16BE(deltas + segment * 2);
    const rangeOffsetAt = rangeOffsets + segment * 2;
    const rangeOffset = cmap.readUInt16BE(rangeOffsetAt);
    for (let code = first; code <= last && code !== 0xffff; code += 1) {
      let glyph = (code + delta) & 0xffff;
      if (rangeOffset !== 0) {
        const index = cmap.readUInt16BE(rangeOffsetAt + rangeOffset + (code - first) * 2);
        glyph = index === 0 ? 0 : (index + delta) & 0xffff;
      }
      if (glyph !== 0) glyphs.set(code, glyph);
    }
  }
  return glyphs;
}

// The code points a CSS `unicode-range` names: `U+0131`, `U+0100-02BA` and `U+4??`.
export function unicodeRange(range: string): (code: number) => boolean {
  const spans = [...range.matchAll(/U\+([\dA-F?]+)(?:-([\dA-F]+))?/gi)].map(
    ([, first = "", last]) =>
      last === undefined
        ? [parseInt(first.replaceAll("?", "0"), 16), parseInt(first.replaceAll("?", "F"), 16)]
        : [parseInt(first, 16), parseInt(last, 16)],
  );
  return (code) => spans.some(([first = 0, last = 0]) => code >= first && code <= last);
}
