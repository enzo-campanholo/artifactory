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

const stixMathPackage = findPackageJSON("@fontsource/stix-two-math", import.meta.url);
if (stixMathPackage === undefined) throw new Error("can't find @fontsource/stix-two-math");

export const mathFontFile = join(
  dirname(stixMathPackage),
  "files/stix-two-math-latin-400-normal.woff2",
);

export { fontCharacters, mathVariantCharacters };
