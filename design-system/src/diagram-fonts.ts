import { readFileSync } from "node:fs";
import { findPackageJSON } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { fontCharacters, unicodeRange } from "./font-characters.ts";

const font = (name: string) => fileURLToPath(new URL(`./fonts/${name}.ttf`, import.meta.url));

// D2 measures and embeds static TTFs, so these are Archivo's variable fonts pinned at the frame's
// 88% width, made once from google/fonts' `ofl/archivo` at 95f4904f with fontTools:
// `fonttools varLib.instancer 'Archivo[wdth,wght].ttf' wght=500 wdth=88 -o archivo-88-500.ttf`,
// then the same at 700, and from `Archivo-Italic[wdth,wght].ttf` at 500.
// The frame is never set at 400, so D2's regular is 500 and its semibold is 700.
export const diagramFonts = {
  regular: font("archivo-88-500"),
  italic: font("archivo-88-500-italic"),
  bold: font("archivo-88-700"),
  semibold: font("archivo-88-700"),
};

const tokens = new URL("./tokens.css", import.meta.url);

// The characters the page's frame family draws in its upright faces: each `@font-face` of the first
// family `--font-frame` names, its file's characters within its `unicode-range`.
function frameCharacters(): Set<number> {
  const css = readFileSync(tokens, "utf8");
  const family = /--font-frame:\s*"([^"]+)"/.exec(css)?.[1];
  const characters = new Set<number>();
  for (const [, face = ""] of css.matchAll(/@font-face\s*\{([^}]*)\}/g)) {
    if (/font-family:\s*"([^"]+)"/.exec(face)?.[1] !== family) continue;
    if (/font-style:\s*italic/.test(face)) continue;
    const src = /url\("([^"]+)"\)/.exec(face)?.[1] ?? "";
    const inRange = unicodeRange(/unicode-range:([^;]+)/.exec(face)?.[1] ?? "U+0-10FFFF");
    for (const code of fontCharacters(readFileSync(fontFile(src)))) {
      if (inRange(code)) characters.add(code);
    }
  }
  if (characters.size === 0) throw new Error(`no @font-face for ${String(family)} in tokens.css`);
  return characters;
}

function fontFile(src: string): string {
  if (src.startsWith(".")) return fileURLToPath(new URL(src, tokens));
  const [scope = "", name = "", ...path] = src.split("/");
  const manifest = findPackageJSON(`${scope}/${name}`, tokens);
  if (manifest === undefined) throw new Error(`can't find ${scope}/${name}`);
  return join(dirname(manifest), ...path);
}

let frame: Set<number> | undefined;

// D2 embeds a base64 WOFF of every face it uses in every diagram. Regular, bold and semibold are
// the page's own frame face (`Archivo Variable` at 88% width, 500 and 700), already loaded once
// for the document, so pointing those rules at the frame tokens drops the duplicate font copies.
// The page's faces carry fewer characters than D2's, so a diagram with text they don't draw (π, ≈,
// arrows) keeps D2's faces, which would otherwise fall back to a system font for those. Italic and
// mono stay embedded because the page doesn't load Archivo italic or D2's code face. D2's faces
// carry no kerning, so the frame face sets the labels unkerned, at the widths D2 laid out.
export function inFrameFont(svg: string): string {
  frame ??= frameCharacters();
  for (const character of textOf(svg)) {
    // Only the markup's own spacing goes unchecked: the font lacks U+202F, U+3000 and other spaces.
    if (!/[ \t\r\n]/.test(character) && !frame.has(character.codePointAt(0) ?? 0)) return svg;
  }
  return svg
    .replace(
      /@font-face\s*\{\s*font-family:\s*"?d2-[\w-]+-font-(?:regular|bold|semibold)"?;\s*src:\s*url\("?data:application\/font-woff;base64,[\w+/=]+"?\);\s*\}/g,
      "",
    )
    .replace(
      /font-family:\s*"d2-[\w-]+-font-(regular|bold|semibold)";/g,
      (_rule, face: string) =>
        `font-family:var(--font-frame);font-stretch:var(--font-stretch-frame);font-weight:var(--font-weight-${face === "regular" ? "frame" : "frame-strong"});font-kerning:none;`,
    );
}

const entities: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

// Every character the diagram writes, its italic and code included, outside its stylesheets.
function textOf(svg: string): string {
  return svg
    .replace(/<style[\s\S]*?<\/style>/g, "")
    .replace(/<[^>]*>/g, "")
    .replace(/&#x([\da-f]+);/gi, (_, hex: string) => String.fromCodePoint(Number.parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, decimal: string) =>
      String.fromCodePoint(Number.parseInt(decimal, 10)),
    )
    .replace(/&(\w+);/g, (entity, name: string) => entities[name] ?? entity);
}
