import { createHash } from "node:crypto";
import { readdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { scanHtml } from "@artifactory/design-system/html-reader";
import {
  fontCharacters,
  mathAutohinterCharacters,
  mathFontFile,
  mathGreekAutohinterCharacters,
  mathSiteFamily,
  mathStretchyCharacters,
  mathVariantCharacters,
} from "@artifactory/design-system/math-font";
import subsetFont from "subset-font";
import type { BuiltPage } from "./built-output.ts";

const coreFace = /@font-face\{[^}]*font-family:"?STIX Two Math"?;[^}]*stix-two-math-core\.[^}]*\}/;
const mathRule = "math{font-family:var(--font-math)}";
const encodedMathTag = /\\u003cmath\b/i;

// Runs once after every page is built so one shared cut covers all pages without a second math
// font download on navigation. Declares a separate family ahead of `var(--font-math)` because two
// faces sharing one family name trigger an extra formula relayout in Chrome and MathML reads
// stretchy operators and MATH variants from the first font only; pages without math keep the
// original stylesheet so they pay no extra CSS bytes.
export async function cutMathFont(outDir: string, pages: BuiltPage[]): Promise<void> {
  const formulaCharacters = new Set<number>();
  const mathPages: BuiltPage[] = [];
  const plainPages: BuiltPage[] = [];
  for (const page of pages) {
    if (scanMathOnPage(page.html, formulaCharacters)) mathPages.push(page);
    else plainPages.push(page);
  }
  if (formulaCharacters.size === 0) return;

  const fullFont = await readFile(mathFontFile);
  const hasGreek = [...formulaCharacters].some((code) => code >= 0x0370 && code <= 0x03ff);
  const kept = new Set<number>([
    ...formulaCharacters,
    ...mathVariantCharacters(fullFont),
    ...mathStretchyCharacters,
    ...mathAutohinterCharacters,
    ...(hasGreek ? mathGreekAutohinterCharacters : []),
  ]);
  const text = [...kept]
    .sort((a, b) => a - b)
    .map((code) => String.fromCodePoint(code))
    .join("");
  const subset = await subsetFont(fullFont, text, { targetFormat: "woff2" });
  const covered = fontCharacters(subset);

  const astroDir = join(outDir, "_astro");
  const fontAsset = `stix-two-math-site.${contentHash(subset)}.woff2`;
  await writeFile(join(astroDir, fontAsset), subset);

  const face = `@font-face{font-family:"${mathSiteFamily}";src:url(/_astro/${fontAsset})format("woff2");font-display:swap;unicode-range:${formatUnicodeRange(covered)}}`;
  const { injected, renames } = await injectMathFace(astroDir, face, mathPages, plainPages);
  if (injected === 0) {
    throw new Error(
      "the built site has <math> elements, but no stylesheet in dist/_astro/ declares STIX Two Math",
    );
  }
  await rewriteCssLinks(outDir, mathPages, renames);
}

// MathML Core applies `text-transform: math-auto` to single-character `<mi>` elements
// without `mathvariant="normal"`, turning e.g. `x` into `𝑥` (U+1D465) before font matching.
function scanMathOnPage(html: string, characters: Set<number>): boolean {
  if (!/<math\b|\\u003cmath\b/i.test(html)) return false;
  let hasMath = false;
  let mathDepth = 0;
  let mi: { depth: number; text: string } | undefined;
  for (const token of scanHtml(html)) {
    if (token.kind === "raw") {
      if (
        token.name === "script" &&
        token.attributes.get("type") === "application/json" &&
        encodedMathTag.test(token.content)
      ) {
        hasMath = true;
      }
      continue;
    }
    if (token.kind === "open") {
      if (token.name === "math") {
        hasMath = true;
        if (!token.selfClosing) mathDepth += 1;
      } else if (
        mathDepth > 0 &&
        token.name === "mi" &&
        !token.selfClosing &&
        token.attributes.get("mathvariant")?.toLowerCase() !== "normal"
      ) {
        mi = { depth: token.depth, text: "" };
      }
      continue;
    }
    if (token.kind === "text") {
      if (mathDepth === 0) continue;
      for (const character of token.decoded) {
        const code = character.codePointAt(0) ?? 0;
        if (code >= 0x20) characters.add(code);
      }
      if (mi !== undefined) mi.text += token.decoded;
      continue;
    }
    if (mi?.depth === token.depth) {
      const symbols = Array.from(mi.text.trim());
      if (symbols.length === 1) {
        const italic = mathAutoItalic(symbols[0]?.codePointAt(0) ?? 0);
        if (italic !== undefined) characters.add(italic);
      }
      mi = undefined;
    }
    if (token.name === "math" && mathDepth > 0) mathDepth -= 1;
  }
  return hasMath;
}

// W3C MathML Core Appendix C.1 (italic mappings for `text-transform: math-auto`).
function mathAutoItalic(code: number): number | undefined {
  if (code >= 0x0041 && code <= 0x005a) return code + 0x1d3f3;
  if (code === 0x0068) return 0x210e;
  if (code >= 0x0061 && code <= 0x007a) return code + 0x1d3ed;
  if (code === 0x0131) return 0x1d6a4;
  if (code === 0x0237) return 0x1d6a5;
  if ((code >= 0x0391 && code <= 0x03a1) || (code >= 0x03a3 && code <= 0x03a9))
    return code + 0x1d351;
  if (code === 0x03f4) return 0x1d6f3;
  if (code === 0x2207) return 0x1d6fb;
  if (code >= 0x03b1 && code <= 0x03c9) return code + 0x1d34b;
  if (code === 0x2202) return 0x1d715;
  if (code === 0x03f5) return 0x1d716;
  if (code === 0x03d1) return 0x1d717;
  if (code === 0x03f0) return 0x1d718;
  if (code === 0x03d5) return 0x1d719;
  if (code === 0x03f1) return 0x1d71a;
  if (code === 0x03d6) return 0x1d71b;
  return undefined;
}

async function injectMathFace(
  astroDir: string,
  face: string,
  mathPages: BuiltPage[],
  plainPages: BuiltPage[],
): Promise<{ injected: number; renames: Map<string, string> }> {
  let injected = 0;
  const renames = new Map<string, string>();
  const cssFiles = (await readdir(astroDir)).filter((file) => file.endsWith(".css")).sort();
  for (const file of cssFiles) {
    const href = `/_astro/${file}`;
    if (!mathPages.some(({ html }) => html.includes(href))) continue;
    const css = await readFile(join(astroDir, file), "utf8");
    const match = coreFace.exec(css);
    if (match === null) continue;
    if (!css.includes(mathRule)) {
      throw new Error(`stylesheet ${file} declares STIX Two Math without a math font-family rule`);
    }
    const updated = `${css.slice(0, match.index)}${face}${css.slice(match.index)}`.replace(
      mathRule,
      `math{font-family:"${mathSiteFamily}",var(--font-math)}`,
    );
    const nextFile = rehashCssName(file, updated);
    await writeFile(join(astroDir, nextFile), updated);
    injected += 1;
    if (nextFile !== file) {
      if (!plainPages.some(({ html }) => html.includes(href))) {
        await rm(join(astroDir, file), { force: true });
      }
      renames.set(href, `/_astro/${nextFile}`);
    }
  }
  return { injected, renames };
}

function rehashCssName(file: string, css: string): string {
  const hash = contentHash(css);
  const replaced = file.replace(/\.[\w-]+\.css$/, `.${hash}.css`);
  return replaced === file ? `${file.slice(0, -4)}.${hash}.css` : replaced;
}

async function rewriteCssLinks(
  outDir: string,
  pages: BuiltPage[],
  renames: Map<string, string>,
): Promise<void> {
  if (renames.size === 0) return;
  await Promise.all(
    pages.map(async (page) => {
      let html = page.html;
      for (const [from, to] of renames) html = html.replaceAll(from, to);
      if (html === page.html) return;
      page.html = html;
      await writeFile(join(outDir, page.file), html);
    }),
  );
}

function formatUnicodeRange(codes: Set<number>): string {
  const sorted = [...codes].sort((a, b) => a - b);
  const ranges: string[] = [];
  let start = sorted[0];
  let end = start;
  for (const code of sorted.slice(1)) {
    if (end !== undefined && code === end + 1) {
      end = code;
      continue;
    }
    if (start !== undefined && end !== undefined) ranges.push(formatSpan(start, end));
    start = code;
    end = code;
  }
  if (start !== undefined && end !== undefined) ranges.push(formatSpan(start, end));
  return ranges.join(",");
}

function formatSpan(start: number, end: number): string {
  const hex = (code: number) => code.toString(16).toUpperCase();
  return start === end ? `U+${hex(start)}` : `U+${hex(start)}-${hex(end)}`;
}

function contentHash(data: Buffer | string): string {
  return createHash("sha256").update(data).digest("base64url").slice(0, 8);
}
