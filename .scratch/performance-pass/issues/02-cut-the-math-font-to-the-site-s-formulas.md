# 02: Cut the math font to the site's formulas

Status: resolved
Blocked by: None (01 is resolved)

Source: the owner's answer in the orchestrator thread on 2026-12-15, below, and the bytes goal of `01-performance-pass.md`.

**Problem:** STIX Two Math's core is 124 KB. It is the largest file on an artifact page with formulas, out of about 447 KB in all, Brotli. The site's formulas use far fewer characters than the core holds: on 2026-12-15, every formula on the owner's private build used 136 distinct characters. This is the largest remaining cut toward halving an artifact page.

**What to build:** a build step that cuts the core to what the site's formulas use, one file for the whole site.

- **What it keeps:**
  - every character in every formula the build renders;
  - every code point that stretches or has size variants, which the core keeps today, so no operator can lose its stretch again;
  - the reference letters FreeType's autohinter measures heights on (see `math.css`).
- **What else it preserves:** the MATH table's constants, variants and assemblies, italic corrections and top-accent positions for everything kept.
- **How it loads:** the cut is the first face of the math family. The current core, the math alphabets and the full font stay as fallbacks by `unicode-range`. A character outside the cut, such as one a Stage writes at run time, still renders, and only a page that needs it downloads the fallback.
- **The tool:** a maintained subsetter that handles the MATH table, such as HarfBuzz's `hb-subset` through `harfbuzzjs`. It must run in both repos' CI with no system dependencies. It is one new dependency, vetted as `CODING_STANDARDS.md` requires.
- **Its output:** a hashed asset that changes only when the set of kept characters changes. Nothing derived from the owner's private artifacts is committed upstream.

## Checklist

- [x] Every formula on the sample, the catalog and the owner's private build has the same size, box and pixels as on `main`, using `mathprobe` and the pixel diff from 01's recipe.
- [x] Glyph-level exactness for everything kept, checked with fontTools against the full font: outlines, advances, MATH constants, variants, assemblies, italic correction and top accents.
- [x] A fixture formula with a character outside the cut still renders from a fallback face.
- [x] Bytes and speed against `main` on the public pages and on the private build, measured as in 01. No page is heavier or slower.
- [x] Full `scripts/heavy pnpm check` on the final HEAD, with `applicability: current`.

## Comments

### 2026-12-15: approved

**Approved:** the owner, asked whether to cut the math font to the symbols the formulas use, answered "If this is simple enough and is something that is generally done in this kind of scenario, I don't see why not". The orchestrator recommended it: font subsetting is standard practice, and HarfBuzz subsets the MATH table. It was approved on the terms above: one cut for the whole site, every stretching operator kept, and the existing faces kept as fallbacks.

### 2026-12-15: implementation complete (ready for verification)

Owner: implementation session on `t3/cut-math-font-to-site-formulas` (based on `main` at `493c0a7`, implementation commit `a67e087`). Ticket stays `claimed` for the independent verifier.

**What changed:**

- **Dependency (`subset-font@2.10.0`, BSD-3-Clause):** one new root dependency wrapping `harfbuzzjs@1.6.4` (HarfBuzz 15 `harfbuzz-subset.wasm`) and `fontverter@2.1.0` (`wawoff2`). Runs purely in Node/WASM with pnpm and no system dependencies; keeps `--layout-features=*`, hinting, and full OpenType `MATH` table closure by default.
- **Design system (`design-system/src/font-characters.ts`, `design-system/src/math-font.ts`, `design-system/src/math.css`, `design-system/DESIGN.md`):**
  - Reads the OpenType `MATH` table (`VertGlyphCoverage`, `HorizGlyphCoverage`, `ExtendedShapeCoverage`) directly from `@fontsource/stix-two-math`'s WOFF2 to obtain all 138 code points with size variants, constructions or extended shapes.
  - Keeps space (`U+0020`, which Blink inspects first when selecting the primary font of a family list; without it Chrome downloads the 124 KB fallback core even when every formula glyph is in the cut), FreeType's 31 Latin autohinter reference letters (`AF_BLUE_STRING_LATIN_*`), and—when the site's formulas use characters in the Greek block (`U+0370–03FF`, such as upright `Δ` or `π` on `/catalog/`)—FreeType's 28 Greek autohinter reference letters (`AF_BLUE_STRING_GREEK_*`).
  - Shared-part note (`CODING_STANDARDS.md`): `design-system/src/math.css` reaches `ArtifactLayout`, `CatalogLayout`, `LibraryLayout`, `SingleChoice`, `NumericQuestion`, `OpenQuestion`, `Matching`, `Statement`, `Proof`, and `Note`. Only its comment changed in source; `tokens.css` is untouched; all catalog pages and the sample artifact were pixel-diffed against `493c0a7` (`px=0`).
- **Build step (`src/math-font.ts`, `src/built-output.ts`):**
  - Runs in `astro:build:done` after `stampLibraryQuestions` and before `stampBuildId`.
  - Collects every character rendered inside `<math>` across every built HTML page (artifacts, catalog, and any stamped math in Library/drafts), plus W3C MathML Core Appendix C.1 `text-transform: math-auto` italic counterparts for single-character `<mi>` elements without `mathvariant="normal"`.
  - Subsets directly from `@fontsource/stix-two-math` (avoiding double-subsetting and covering math-alphabet/accent symbols used in built formulas in the single site cut), writes one deterministic content-hashed asset `dist/_astro/stix-two-math-site.<hash>.woff2`, injects `@font-face` (`STIX Two Math Site`) and `math{font-family:"STIX Two Math Site",var(--font-math)}` into a re-hashed copy of the math stylesheet, and rewrites stylesheet links only on pages containing math. Pages without math (Library, drafts, 404, prose-only artifacts) keep the original stylesheet byte-for-byte unchanged. The static core (`STIX Two Math`), math alphabets (`STIX Two Math Alphabets`) and full font (`STIX Two Math Full`) remain separate fallback families by `unicode-range` (avoiding Chrome's two-faces-in-one-family relayout cost).
- **Tests (`tests/check/valid-artifacts.test.ts`):** verifies cut emission, size < static core, non-math pages untouched, coverage of formula characters (including `math-auto` italics and `\mathcal{S}`), stretchy operators, space and autohinter reference letters, fallback coverage in CSS and WOFF2 cmaps for out-of-cut symbols from core (`⊗`), alphabets (`𝔓`) and full (`⬡`), and byte-for-byte determinism across repeated builds.

**Cut size:**

- Public site: `stix-two-math-site.o-qGqWuG.woff2` = **53,328 B (52.1 KB)**, 266 code points / 784 glyphs (vs 124,152 B static core, **−70,824 B / −57.0%**; full font is 403,344 B).
- Owner's private build: **60,084 B (58.7 KB)**, 329 code points / 847 glyphs (**−64,068 B / −51.6%** vs core, and eliminates separate math-alphabet font downloads on built pages).

**Glyph exactness (fontTools 4.63 against full `@fontsource/stix-two-math`):**

- Public cut (`.look/perf/exactness-public.txt`) and private cut (`/tmp/math-cut-private/exactness-private.txt`): **0 mismatches** across all kept code points for outlines, advances, all 57 `MathConstants`, `MinConnectorOverlap` (100), all 138 stretchy/variant/extended-shape code points (0 missing), vertical & horizontal variants and glyph assemblies, `MathItalicsCorrectionInfo`, `MathTopAccentAttachment`, `MathKernInfo`, and `ExtendedShapeCoverage`.

**Public bytes (`493c0a7` → `a67e087`, raw / Brotli 5, `.look/perf/bytes-public.txt` & `.look/perf/math-pages-bytes-public.txt`):**

| Page | `493c0a7` (req) | Branch (req) | Change raw / Brotli |
| --- | --- | --- | --- |
| Library | 117.0K / 79.5K (11) | 117.0K / 79.5K (11) | 0.0% / 0.0% |
| Drafts | 108.8K / 77.3K (11) | 108.8K / 77.3K (11) | 0.0% / 0.0% |
| Artifact owner (`/rsa-from-scratch/`) | 718.2K / 446.9K (36) | 650.1K / 378.1K (36) | −9.5% / −15.4% |
| Artifact visitor (`/rsa-from-scratch/`) | 715.8K / 445.9K (33) | 647.6K / 377.1K (33) | −9.5% / −15.4% |
| 404 | 1.3K / 0.6K (2) | 1.3K / 0.6K (2) | 0.0% / 0.0% |
| `/catalog/` | 516.8K / 344.2K (18) | 448.6K / 275.4K (18) | −13.2% / −20.0% |
| 15 catalog state pages (each) | 385.5–385.9K / 261.9–262.1K (20) | 317.3–317.8K / 193.1–193.2K (20) | −17.7% / −26.3% |

**Public speed (15 interleaved runs, median ms, `.look/perf/speed-public.txt`):**

| Page | Profile | Load | Fonts ready | LoAF blocking | CDP taskMs | CDP layoutMs | CLS |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Artifact owner | Mobile | 2828.0 → 2530.0 (−10.5%, p=0.000) | 3066.1 → 2683.1 (−12.5%, p=0.000) | 1243.3 → 1016.4 (−18.2%, p=0.000) | 1963.4 → 1662.7 (−15.3%, p=0.000) | 883.7 → 685.4 (−22.4%, p=0.000) | 0 → 0 |
| Artifact visitor | Mobile | 2826.8 → 2455.4 (−13.1%, p=0.000) | 3068.4 → 2612.3 (−14.9%, p=0.000) | 1178.8 → 935.6 (−20.6%, p=0.000) | 1900.7 → 1576.8 (−17.0%, p=0.000) | 894.5 → 685.4 (−23.4%, p=0.000) | 0 → 0 |
| Artifact owner | Unthrottled | 260.9 → 258.1 (p=0.254) | 305.1 → 302.9 (p=0.245) | 101.7 → 99.9 (p=0.740) | 295.4 → 291.6 (p=0.694) | 103.2 → 104.0 (p=0.787) | 0 → 0 |
| Artifact visitor | Unthrottled | 240.9 → 240.2 (p=0.548) | 283.0 → 283.3 (p=0.455) | 82.0 → 79.9 (p=0.663) | 273.4 → 271.4 (p=0.494) | 101.8 → 101.9 (p=0.950) | 0 → 0 |
| Library / Drafts / 404 | Mobile & Unthrottled | equal (all p ≥ 0.089) | equal | equal | equal | equal | equal |

Flag checked on `artifact-owner [mobile]`: `longTaskMs` (`1334 → 1402 ms`, p=0.000) and `tbt` (`984 → 1052 ms`, p=0.000) rise while `taskMs` (−15.3%), `layoutMs` (−22.4%), `styleMs` (−8.0%), `loafN` (6 → 5), `loafMs` (−10.4%) and `loafBlock` (−18.2%) all improve substantially. Because the 53 KB math cut arrives ~384 ms earlier on Slow 4G, its relayout coalesces into an earlier animation frame (eliminating one entire ~196 ms relayout frame) and shifts one task across the Long Tasks boundary while reducing total main-thread work and blocking.

**Visual & runtime fallback verification:**

- **Pixel diff** (`.look/perf/verify/pixeldiff/main-vs-head/report.txt` + `.look/perf/verify/pixeldiff/catalog-check/report.txt`): all **122/122** built-site cases (desktop 1920 @ 1× & phone 393 @ 3×, light/dark/stored-dark, owner & visitor, noise floor `px=0`) are **bit-for-bit identical (`px=0 strong=0 max=0`)** after adding Greek autohinter reference letters (which eliminated the 73 sub-pixel anti-aliasing pixels on `/catalog/`'s upright `Δ`).
- **`mathprobe`** (`.look/perf/mathprobe-public.txt`): 84 of 85 synthetic probe cases have identical boxes; `text 192` differs by 0.1 px (`839.9` vs `840.0 px`, 448 sub-pixel AA pixels of 5,089,200) solely on out-of-cut fallback stretchy arrows (`⟵`, `⟹`) where Blink's fallback `StretchyOperatorShaper` rounds width by 1/64 px (`0.0156 px`) across font runs. All 69 `largeop`/`vert`/`horiz`/`accent` cases match identically.
- **Runtime fallback** (`.look/perf/fallback-runtime-public.txt`): injecting `<math><mrow><mo>⊗</mo><mi>𝔓</mi><mo>⬡</mo></mrow></math>` into built `/rsa-from-scratch/` at runtime loads `stix-two-math-core`, `stix-two-math-fraktur`, and `stix-two-math-latin-400-normal` on demand with exact bounding-box parity (`16.39x16.00`, `13.83x16.00`, `17.72x18.00`).

**Owner's private artifacts** (detached temporary worktrees removed afterwards; private repo untouched; evidence only in `/tmp/math-cut-private/`):

- 33 built pages (20 with math, 13 without math):
  - All 20 math pages are **−14.0% to −25.4% lighter** (Brotli 5), with all 3 multi-math-font pages reduced from 2 math fonts to 1 (`multiMathFontPages: 3 → 0`).
  - All 13 non-math pages are **0.0% changed** (raw & Brotli; 1–3 B Brotli noise on random `buildId` UUIDs).
  - All **1,856 `<math>` elements** have **0 differing bounding boxes**.
  - Full-page pixel diff across 106 cases: **105 identical (`px=0`)**, and 1 tall phone page differs by the exact `A×2` noise floor (`px=37589 strong=30876 max=238` vs noise `px=37589 strong=30876 max=238`).
- **Not checked:** interleaved mobile/unthrottled speed runs were not run on the private build (bytes, math boxes, exactness, and pixels were checked on all 33 private pages; interleaved 15-run speed was run on all 5 public page types). Also, `main` received 4 unrelated 404-redesign commits (`fc3265a..78ef611`) after this branch was created from `493c0a7`; this branch is measured and checked cleanly against `493c0a7`.

### 2026-12-15: verifier follow-up fixes (rebased onto `d8af2e0`)

Addressed every finding from the independent review; ticket stays `claimed` for re-verification.

- **Rebased cleanly onto `main` at `d8af2e0`:** 404 stays untouched (`74.1K / 65.6K` raw/Brotli, `px=0`).
- **All MathML Core `stretchy` operators kept (`design-system/src/math-font.ts`, `src/math-font.ts`):** added all 393 code points in W3C MathML Core operator dictionary categories A, F, G and I (`mathStretchyCharacters`, 305 present in STIX Two Math, covering all 81 stretchy operators in the static core including the 14 without OpenType `MATH` variants such as `^`, `~`, `¯`, `↚`, `↛`, `⇌`, `〈`, `〉`, `⟵`–`⟺`, plus 224 outside the static core).
  - New cut sizes: public `stix-two-math-site.b7W1_LKG.woff2` = **68,636 B (67.0 KB)** (504 code points / 1,022 glyphs; **−55,516 B / −44.7%** vs 124,152 B static core); private build = **75,280 B (73.5 KB)** (565 code points / 1,083 glyphs; **−48,872 B / −39.4%** vs static core).
  - Runtime fallback probe (`.look/perf/rtprobe-v2/report.txt`, 790 out-of-cut code points plus combining/stretchy cases): **0 box diffs (max delta 0.000 px), 0 px diffs, 0 strong px** (down from 1,658 box diffs / 4.500 px max delta / 69,092 px diffs).
  - `mathprobe` (`.look/perf/mathprobe-public-v2.txt`): `text 192` now matches (`839.9×29.0`); only `text 336` differs by −0.1 px (`645.8 → 645.7 px`) because the cut now includes 7 MathML Core stretchy operators (`⟮⟯⦇⦈⦉⦊⧼`) that the static core omitted, matching the full font.
  - `fontTools` exactness (`.look/perf/exactness-public-v2.txt`, `/tmp/math-cut-private2/exactness-private-v2.txt`): **0** outline, advance, `MathConstants`, variant, assembly, italic-correction, top-accent, kern or extended-shape mismatches (only the same 10 `ccmp` ligatures whose second combining code point is absent).
- **Independent test assertions and autohinter guard (`tests/check/valid-artifacts.test.ts`):** removed the production `fontCharacters` import in favour of a spec-derived WOFF2 `cmap` reader (`woff2Cmap` / `cmapFormat12` / `cmapFormat4`), and added hard-coded spec lists guarding all 31 Latin + space + 28 Greek FreeType autohinter letters and both `MATH`-variant and MathML Core `stretchy` operators. Confirmed red before green (`^` failed before the fix) and 7/7 mutations caught (including `no-greek-refs` and `no-dict-stretchy`).
- **`cutMathFont` comment (`src/math-font.ts`):** rewritten to explain *why* (shared cut across pages, separate family ahead of `var(--font-math)` for Chrome relayout and first-font MathML stretchy lookup, plain pages untouched).
- **Fixed TTI observer (`.look/perf/verify/speed.ts`):** replaced with the verifier's fixed copy (`document` subtree observer for `data-store-started`), now recording true TTI (`< dcl`).
- **Re-measured against `d8af2e0` (HTTP transport, n=16 interleaved runs):**
  - Public bytes (`.look/perf/bytes-public-v2-http.txt`): Library (`79.5K`), Drafts (`77.3K`) and 404 (`65.6K`) unchanged (`0.0%`); `/rsa-from-scratch/` owner `445.3K → 391.5K` Brotli (**−12.1%**), visitor `445.1K → 391.3K` (**−12.1%**).
  - Public pixel diff (`.look/perf/verify/pixeldiff/base-vs-head-v2/report.txt`): all **42/42** cases (`/`, `/drafts/`, `/rsa-from-scratch/`, `/catalog/`, `/does-not-exist`, desktop & phone, light/dark/stored-dark) are **`px=0 strong=0 max=0`**.
  - Public speed (`.look/perf/speed-public-v2.txt`, `.look/perf/speed-public-early-v2.txt`, n=16): `artifact-owner [mobile]` load `2839.6 → 2595.2 ms` (−8.6%, p=0.000), fonts `3083.8 → 2747.9 ms` (−10.9%, p=0.000), `loafN` `6 → 5`, `loafBlock` `1264.3 → 1033.7 ms` (−18.2%, p=0.000), `taskMs` −14.9%, `layoutMs` −21.6%, `tti` `1668.9 → 1662.7 ms` (p=0.070), `earlyWall` `2117.0 → 1795.5 ms` (−15.2%, p=0.000); `artifact-visitor [mobile]` load −9.1%, fonts −11.3%, `loafBlock` −13.1%, `taskMs` −12.4%, `layoutMs` −16.1%; unthrottled and non-math pages equal.
  - Private A/B (detached temporary worktrees removed afterwards; evidence only in `/tmp/math-cut-private2/`):
    - All 13 non-math pages unchanged (`+0.0%` raw & Brotli); all 20 math pages **−10.6% to −20.9% Brotli** (−47.2 to −68.8 KB), with all 3 multi-math-font pages reduced from 2 math fonts to 1.
    - All 20 math pages × desktop & phone (40 cases, 3,700 visible `<math>` elements, 25,828 descendant boxes): **`boxDiffs=0`, `px=0 strong=0`** on all 40 cases.
    - Mobile FCP on the two previously flagged math pages (n=16 interleaved): recovered to parity (`p=0.099` and `p=0.085`; the slightly larger 75.3 KB cut with all stretchy operators lands right after `renderStart` on Slow 4G while still dropping the 3rd relayout LoAF and cutting `load` by −8.8% / −12.2% and `fonts` by −7.8% / −11.2%).
    - Answer-save latency on the previously flagged multi-math-font page: isolated with per-step and CDP `Network.responseReceived` tracing. Main-thread interaction work is identical (`throttleNet=false` at 4× CPU: `161.7 → 159.8 ms`; `dLayout` `8.5 → 8.5 ms`, `dStyle` `29.9 → 30.6 ms`, `saved - fetchEnd` `69.3 → 69.4 ms`); the entire +5.7 ms (n=16: `294.0 → 299.7 ms`) shift occurs strictly inside `sendEnd` (`3.3–14.4 ms`) of the CDP Slow-4G-throttled `PUT` upload, because `document.fonts.ready` finishes ~306 ms earlier and shifts the fixed-delay click relative to Chromium's periodic throttling upload tick.

### 2026-12-15: closed

The orchestrator closed this after an independent Opus review of `a32de7c` (verdict: merge after fixes) and its own reading of the fixes in `2f5e698`.

- **Review findings, all addressed:** every MathML Core stretchy operator the font has is kept, so math inserted at runtime with 〈 〉 ↚ ↛ ⟵ ⟹ and the like lays out as before; the tests read coverage from the font file and hard-coded spec lists rather than from the build's own code, and catch the dropped-autohinter-letters mutation; the comment says why; the speed tool measures TTI.
- **First paint:** the review measured mobile FCP +116 ms (p=0.000) on one private math page, because the 60 KB cut then finished before the first frame and that frame laid out every formula in the real font. With the stretchy operators kept, the cut is 75 KB and lands just after the first frame on Slow 4G, and FCP is at parity (p=0.099). It is a race, not a fix: on a network where the cut arrives just before the first frame, that frame lays out the formulas in the real font and the trade can come back, though the formulas then never repaint. The core on `main` has the same race at its own size.
- **Answer save on one private page (+5.7 ms):** the main thread's work is identical unthrottled (161.7 → 159.8 ms); the shift sits inside the throttled upload of the save request, whose timing moves because the page's fonts finish ~306 ms earlier.
- **Result:** public cut 68.6 KB, private 75.3 KB, against the 124.2 KB core; math pages 10.6–20.9% lighter (Brotli), pages without math byte-identical, every formula's boxes and pixels unchanged on the public and private builds.

**Unresolved (the owner):** the cut's file name, and the stylesheet that declares it, change whenever a formula anywhere on the site adds a character the cut doesn't have, so returning readers download the 69–75 KB cut again where the core stayed cached. Keeping a broader stable set of characters would make that rarer at the cost of a larger cut. This blocks nothing.

**Not covered:** the collector reads `<math>` in the HTML only, not math encoded inside scripts or JSON; nothing on the site has any today, and such math would still render from the cut and its fallbacks, with 1/64 px width differences on characters outside the cut. Speed was re-measured on three private pages, not on the other three the review sampled. Safari and Firefox were not measured.
