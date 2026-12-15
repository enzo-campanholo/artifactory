# 02: Cut the math font to the site's formulas

Status: ready-for-agent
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

- [ ] Every formula on the sample, the catalog and the owner's private build has the same size, box and pixels as on `main`, using `mathprobe` and the pixel diff from 01's recipe.
- [ ] Glyph-level exactness for everything kept, checked with fontTools against the full font: outlines, advances, MATH constants, variants, assemblies, italic correction and top accents.
- [ ] A fixture formula with a character outside the cut still renders from a fallback face.
- [ ] Bytes and speed against `main` on the public pages and on the private build, measured as in 01. No page is heavier or slower.
- [ ] Full `scripts/heavy pnpm check` on the final HEAD, with `applicability: current`.

## Comments

### 2026-12-15: approved

**Approved:** the owner, asked whether to cut the math font to the symbols the formulas use, answered "If this is simple enough and is something that is generally done in this kind of scenario, I don't see why not". The orchestrator recommended it: font subsetting is standard practice, and HarfBuzz subsets the MATH table. It was approved on the terms above: one cut for the whole site, every stretching operator kept, and the existing faces kept as fallbacks.
