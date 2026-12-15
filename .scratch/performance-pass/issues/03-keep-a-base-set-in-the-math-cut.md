# 03: Keep a base set of common characters in the math cut

Status: ready-for-agent
Blocked by: None (02 is resolved)

Source: [02's closing comment](02-cut-the-math-font-to-the-site-s-formulas.md#2026-12-15-closed), its Unresolved item, and the owner's answer in the orchestrator thread on 2026-12-15, below.

**Problem:** the math cut keeps only the characters the built site's formulas use, on top of the stretchy operators and the autohinter letters. So its file name, and the name of the stylesheet that declares it, change whenever a formula anywhere on the site uses a character the cut didn't have, and every returning reader then downloads the whole cut again (69 KB public, 75 KB on the owner's private build; WOFF2 is already compressed). The core it replaced changed only with its package.

That happens often. Ordered by the date each was added, 14 of the owner's 20 private artifacts with formulas used a character no earlier artifact had, and 6 of the last 9 did. Most of those characters were plain Latin letters, Greek letters and common operators (≥ ≠ ∈ ⊆ ∪ ∩ ∅ ∉ ⇒ ∀ ∫ ∥ ←); the rest were math alphabets (𝖳, 𝚊, 𝒮) and accented Latin letters in text.

**What to build:** the cut also keeps a fixed base set, so a new artifact changes the cut only when it uses a character outside the base set and outside the site's formulas so far.

- **The base set**, kept only where STIX Two Math has a glyph:
  - Basic Latin (U+0020–007E) and Latin-1 Supplement (U+00A0–00FF);
  - the Greek letters (U+0391–03A9, U+03B1–03C9) and the variant forms ϑ ϕ ϖ ϰ ϱ ϵ;
  - the math italic Latin and Greek alphabets that `text-transform: math-auto` maps single-letter `<mi>` to (U+1D434–1D467 with U+210E, U+1D6E2–1D71B);
  - a hard-coded list of common operators, relations, arrows and letterlike symbols, starting from the list the orchestrator measured: `≤≥≠≈≡≅∼≃∝≪≫∈∉∋⊂⊃⊆⊇⊄∪∩∖∅∀∃∄¬∧∨⊕⊗⊙⊥∥∠∞∑∏∐∫∬∮∂∇±∓×÷⋅·∘∗√∛∴∵…⋯⋮⋱′″‴ℕℤℚℝℂℓ℘ℵ⇒⇔⇐→←↔↦↑↓⟹⟸⟺⟶⟵∣∤⌊⌋⌈⌉⟨⟩`.
- **What it costs:** measured by the orchestrator on 2026-12-15 with this base set minus Latin-1's letters, the cut grows from 68.6 to 87.3 KB on the public build and from 75.3 to 88.3 KB on the private one, against the 124.2 KB core. With the base set, the private artifacts above would have changed the cut 4 times instead of 14, and 2 of those 4 only for accented Latin letters, which Latin-1 now covers.
- **What stays:** everything 02 keeps and preserves, the fallbacks, and the rule that pages without formulas don't change.

## Checklist

- [ ] The base set is kept, hard-coded in `design-system/src/math-font.ts` beside the stretchy and autohinter sets, with a comment saying why.
- [ ] Seam 1: a test that fails if a character of the base set is missing from the cut's `unicode-range`, read independently of the build's own code, as 02's tests do. Red before green.
- [ ] Glyph-level exactness for everything kept, checked with fontTools against the full font, as in 02.
- [ ] Every formula on the public build and the owner's private build has the same boxes and pixels as on `main`.
- [ ] Bytes and mobile speed against `main`, public and private, measured as in 02, with the cut's size. A larger cut is expected; first paint, TTI and answer save must not regress, and load and fonts-ready must stay faster than before 02.
- [ ] Two private A/B builds that differ only by one added artifact using only base-set characters produce the same cut file name.
- [ ] `pnpm check` passes on the closing commit, with `applicability: current`.

## Comments

### 2026-12-15: approved

**Approved:** a fixed base set in the math cut, as above. The orchestrator recommended it after measuring the cost and how often the owner's artifacts add new characters; the owner answered "go with your recommendation" in the orchestrator thread on 2026-12-15. The file names of the owner's private artifacts aren't recorded here; the counts above come from the private build in `/tmp`.
