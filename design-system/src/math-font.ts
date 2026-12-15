import { findPackageJSON } from "node:module";
import { dirname, join } from "node:path";
import { fontCharacters, mathVariantCharacters } from "./font-characters.ts";

export const mathSiteFamily = "STIX Two Math Site";

// Space (U+0020) plus the reference letters FreeType's autohinter measures a font's heights on,
// which Chrome's light hinting reads. Blink checks U+0020 first when picking a font family's
// primary font, so leaving space out causes Chrome to download the fallback core even when every
// formula glyph is in the cut; leaving the reference letters out shifts accents by a pixel (see
// `math.css`).
export const mathAutohinterCharacters = Array.from(
  " CEHLOQSTUZbcdefghijknopqrsuvxyz",
  (letter) => letter.codePointAt(0) ?? 0,
);

// FreeType's Greek autohinter blue strings (`AF_BLUE_STRING_GREEK_*`). Needed whenever a site's
// formulas use characters in the Greek Unicode block (such as upright `Δ` or `π`), so Chrome's
// light hinting aligns Greek cap-height and x-height identically to the full font.
export const mathGreekAutohinterCharacters = Array.from(
  "ΒΓΔΕΖΘΞΟΩαβγδεζηθιλμξοπρστφχψω",
  (letter) => letter.codePointAt(0) ?? 0,
);

// Every code point the W3C MathML Core operator dictionary marks `stretchy` (categories A, F, G
// and I: https://w3c.github.io/mathml-core/#operator-dictionary-categories-values). MathML looks
// stretchy operators up in the first font of `--font-math` only, even when STIX Two Math has no
// OpenType MATH variants for them, so dropping them shifts runtime-inserted operators.
const mathStretchyRanges: readonly (readonly [number, number])[] = [
  [0x0028, 0x0029],
  [0x005b, 0x005b],
  [0x005d, 0x005f],
  [0x007b, 0x007e],
  [0x00af, 0x00af],
  [0x02c6, 0x02c7],
  [0x02c9, 0x02c9],
  [0x02cd, 0x02cd],
  [0x02dc, 0x02dc],
  [0x02f7, 0x02f7],
  [0x0302, 0x0302],
  [0x2016, 0x2016],
  [0x203e, 0x203e],
  [0x2190, 0x2195],
  [0x219a, 0x21ae],
  [0x21b0, 0x21b5],
  [0x21b9, 0x21b9],
  [0x21bc, 0x21d5],
  [0x21da, 0x21f0],
  [0x21f3, 0x21ff],
  [0x2308, 0x230b],
  [0x2322, 0x2323],
  [0x2329, 0x232a],
  [0x23b4, 0x23b5],
  [0x23dc, 0x23e1],
  [0x2772, 0x2773],
  [0x2794, 0x2794],
  [0x2799, 0x2799],
  [0x279b, 0x27a1],
  [0x27a5, 0x27a6],
  [0x27a8, 0x27af],
  [0x27b1, 0x27b1],
  [0x27b3, 0x27b3],
  [0x27b5, 0x27b5],
  [0x27b8, 0x27b8],
  [0x27ba, 0x27be],
  [0x27e6, 0x27f1],
  [0x27f4, 0x27ff],
  [0x2900, 0x2920],
  [0x2934, 0x2937],
  [0x2942, 0x2975],
  [0x297c, 0x2980],
  [0x2983, 0x2999],
  [0x29d8, 0x29db],
  [0x29fc, 0x29fd],
  [0x2b04, 0x2b07],
  [0x2b0c, 0x2b11],
  [0x2b30, 0x2b3e],
  [0x2b40, 0x2b4c],
  [0x2b60, 0x2b65],
  [0x2b6a, 0x2b6d],
  [0x2b70, 0x2b73],
  [0x2b7a, 0x2b7d],
  [0x2b80, 0x2b87],
  [0x2b95, 0x2b95],
  [0x2ba0, 0x2baf],
  [0x2bb8, 0x2bb8],
  [0x1eef0, 0x1eef1],
];

export const mathStretchyCharacters = mathStretchyRanges.flatMap(([start, end]) =>
  Array.from({ length: end - start + 1 }, (_, offset) => start + offset),
);

const stixMathPackage = findPackageJSON("@fontsource/stix-two-math", import.meta.url);
if (stixMathPackage === undefined) throw new Error("can't find @fontsource/stix-two-math");

export const mathFontFile = join(
  dirname(stixMathPackage),
  "files/stix-two-math-latin-400-normal.woff2",
);

export { fontCharacters, mathVariantCharacters };
