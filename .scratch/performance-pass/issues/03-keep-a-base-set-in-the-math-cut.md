# 03: Keep a base set of common characters in the math cut

Status: wontfix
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

Not done: the ticket closed as `wontfix`. Every item was met on the unmerged branch `t3/math-cut-base-set`; see the comments below.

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

### 2026-12-15: implemented and measured, one regression to decide

Implementation session on `t3/math-cut-base-set`, commits `6e16503`, `ff95b7a` and `e2eca0c` on `main` at `0947dd6`. Every checklist item is met as written. The status stays `claimed` because the brief for this work allows no regression of any kind. On Slow 4G the bigger cut arrives later and adds main-thread layout work on the public artifact page; see **Unresolved** below.

**What changed:**

- `design-system/src/math-font.ts` keeps `mathBaseCharacters` beside the stretchy and autohinter sets, with a comment saying why. `src/math-font.ts` adds it to the cut. The Greek autohinter letters, kept on `main` only when a formula used Greek, are now always in the base set, so that condition and its list are gone.
- `math.css` and `DESIGN.md` describe the base set. In `math.css` only a comment changed, so the shared part reaches no component differently.
- **Beyond the approved list:** a first stability probe used `\perp` and still renamed the cut. Temml doesn't write the characters LaTeX's names suggest, so the base set also keeps what Temml writes for common commands: `-` is U+2212, `\perp` is ⟂, `\varnothing` is ⌀, `\dot` is U+02D9, and `\sin`, `\log`, `\lim` and every other operator name are followed by U+2061. Together they cost 0.2 KB or less. `\not`'s U+0338 stays out: it brings every negated relation STIX Two Math composes with it (3.9 KB), and no artifact uses it. When a formula uses it, it still joins the cut as before.
- **Test (seam 1):** `tests/check/valid-artifacts.test.ts` checks the base set against the cut's `unicode-range` and `cmap`. It hard-codes the ticket's set, intersects it with the full font's `cmap`, and reads both with the test's own reader. It asserts that only U+03A2 and U+1D455, which Unicode leaves unassigned, are missing from the font. It failed before the implementation: `main`'s cut lacked many base-set code points (∓ ÷ ∘ ∴ ℕ ℤ ℝ ∤ …). A mutation that dropped the Temml additions also failed it, on U+0338, which the set still held then. The fallback example in the cut test moved from ⊗, now in the base set, to ⊛.

**Cut sizes** (WOFF2, against the 124,152 B core):

| Build | `main` `0947dd6` | This branch |
| --- | --- | --- |
| Public | 68,636 B, 504 code points | 92,908 B (90.7 KB), 790 code points |
| Owner's private build | 75,280 B, 565 code points | 93,748 B (91.6 KB), 795 code points |

HarfBuzz also keeps the Unicode mirror of some kept characters (∽ ≌ ⊅ ⋍ ⋰ ⦣ ⫮). That is deterministic, so the name stays stable.

**Cut-name stability:** private B built twice, once as is and once with a throwaway artifact, made only in `/tmp`. That artifact's formulas used 33 characters `main`'s private cut lacks (ℕ ℤ ℚ ℝ ℂ ⊂ ≪ ∧ ∨ ¬ ∃ ⟂ ≅ ≃ ∝ ∇ ∘ ∓ ∠ ℓ ∞ ∼ ∴ ∵ ℘ ∤ …), all in the base set. Both builds produced `stix-two-math-site.8SirikMz.woff2`, byte-identical, with identical stylesheet names and an identical `_astro/` listing.

**Exactness** (fontTools 4.63, `/tmp/math-cut-verify/scripts/exact.py`, each cut against the full font): 1,295 glyph pairs (public) and the private cut all match. That covers outlines, advances, all 56 `MathConstants`, `MinConnectorOverlap`, variants, assemblies, italic corrections, top accents, math kerns and extended shapes. The only flags are `ccmp` ligatures whose second component isn't in the cut: Greek capital + U+0338, and U+0302 + U+0300/0301/0303/0309. That is the same class as `main`'s 10 flags, now 25 because every Greek capital is kept.

**Boxes and pixels** (`boxdiff`, base twice as noise control):

- Public: `/rsa-from-scratch/`, `/catalog/` and its 15 math state pages, desktop and phone. 1,920 visible formulas and 14,136 boxes, 0 box differences, every case `px=0`.
- Full-page pixel diff: those pages plus `/`, `/drafts/` and 404, in light, dark and stored-dark themes, as owner and visitor. 99 of 102 cases are `px=0`. The other 3, on `/catalog/started-over/` and `/catalog/attempt-switched/`, differ in page height, and the base differs from itself the same way. A re-run of those two pages gave 8 of 8 cases `px=0`.
- Private: all 20 math pages, desktop and phone. 3,700 formulas and 25,828 boxes, 0 box differences, `px=0`.
- Runtime probe (`rtprobe`, 790 characters outside `main`'s cut, inserted at run time): 0 box differences. 52 weak pixels (max delta 63, none strong) differ in one cell, U+00AA ª, which now draws from the cut instead of the core. Base against itself gives 0 px. No built formula uses ª.

**Bytes** (Brotli 5, every page, `bytes-all.ts`):

| Pages | Against `main` | Against before 02 |
| --- | --- | --- |
| `/rsa-from-scratch/` | 391.3 → 414.9 KB (+6.0%) | 445.1 → 414.9 KB (−6.8%) |
| `/catalog/` math state pages | 208.1 → 231.8 KB (+11.4%) | 262.0 → 231.8 KB (−11.5%) |
| Private math pages (20) | +18.0 KB each (+3.6% to +8.9%) | −6.6% to −15.4% |
| Pages without math (public and private) | 0.0% | 0.0% |

**Speed** (mobile: Slow 4G and 4× CPU; interleaved with `main` and before 02, n=16; median ms, p from Mann–Whitney). The public pages use `speed.ts`, the private pages `pspeed.ts`, owner with empty state. P1–P3 are three private math pages; P3 uses math alphabets.

| Page | FCP | TTI | Answer save | Load | Fonts ready |
| --- | --- | --- | --- | --- | --- |
| Public owner | 1902 → 1900 (p=0.55) | 1664 → 1675 (p=0.07) | 252.6 → 249.6 (p=0.88) | 2594 → 2643 (+1.9%, p=0.000); before 02: 2840 | 2757 → 2889 (+4.8%, p=0.000); before 02: 3091 |
| Public visitor | 1814 → 1822 (p=0.84) | 1590 → 1595 (p=0.68) | 146.8 → 151.1 (p=0.16) | 2573 → 2637 (+2.5%, p=0.001); before 02: 2841 | 2729 → 2876 (+5.4%, p=0.000); before 02: 3089 |
| P1 | 1650 → 1652 (p=0.71) | 1453 → 1460 (p=0.50) | 313.5 → 315.7 (p=0.60) | 1651 → 1672 (p=0.09); before 02: 1821 | 1872 → 1893 (p=0.07); before 02: 2038 |
| P2 | 1500 → 1460 (p=0.19) | 1357 → 1312 (p=0.11) | 305.5 → 306.3 (p=0.50) | 1667 → 1754 (+5.2%, p=0.000); before 02: 1898 | 1823 → 1907 (+4.6%, p=0.000); before 02: 2051 |
| P3 (alphabets) | 1424 → 1424 (p=0.35) | 1308 → 1306 (p=0.14) | 301.8 → 295.7 (−2.0%, p=0.003) | 1903 → 1988 (+4.5%, p=0.000); before 02: 2212 | 2003 → 2088 (+4.2%, p=0.000); before 02: 2314 |

- FCP, TTI and answer save don't regress on any page.
- Load and fonts-ready are 50–130 ms slower than on `main`, as a larger cut must be, and 6.5–10.1% faster than before 02 on all five pages (p=0.000).

**Unresolved (the orchestrator, then the owner if needed): a throttled main-thread regression on the public artifact page.**

- Against `main`, mobile-throttled:
  - owner: task time +5.8%, layout +11.0%, long-animation-frame blocking +9.1%;
  - visitor: task time +10.8%, layout +14.6%, blocking +10.6%, and a sixth long animation frame where `main` has five.
  - All p ≤ 0.03. Long tasks and TBT fall slightly.
- On the private pages it's mixed: P1 task time +2.0% and layout +2.2% (p≈0.03), P2 better (task time −6.5%, layout −11.5%), P3 equal.
- Unthrottled, the public page is equal on every metric (task time 293.1 → 292.8 ms, layout 103.5 → 102.9 ms, one long animation frame on both).
- So it isn't extra work per page. The cut arrives about 130 ms later on Slow 4G, and its relayout lands in a frame of its own rather than in one already due. 02 measured the same effect in reverse.
- Against before 02, layout and blocking are still lower everywhere: public owner layout 905 → 785 ms, visitor 994 → 877 ms.
- It blocks only closing this ticket. The choices: accept it as the cost of the base set; or keep the base set and make the cut arrive earlier, such as by preloading it on math pages, which is new platform work and needs its own FCP check.

**Evidence:**

- Public: `/tmp/math-cut-base/out/`, with `bytes-*.txt`, `exact-*.txt`, `boxdiff-public/`, `pixeldiff/`, `rtprobe-*/`, `speed-public*.json` and `speed-summary.txt`.
- Private: `/tmp/math-cut-base-private/`, with `bytes-*.txt`, `boxdiff-private/`, `pspeed.json` and `stability.txt`.
- Tools: this worktree's `.look/perf/`.
- The private A/B worktrees are removed after this comment.

**Not covered:** Safari and Firefox. Speed was measured on three private pages, not all 20.

### 2026-12-15: preloading the cut, measured: no variant removes the regression for free

Session on `t3/math-cut-preload`, from `cc0e8e3`. The orchestrator asked whether the cut can reach the browser earlier, so that the throttled regression under **Unresolved** above disappears without costing anything else. It can't: each variant tried moves the cost to first paint. No code is committed, and the branch carries only this comment. The prototype's diff is `/tmp/math-cut-preload/prototype.diff`.

**Tried:** both variants are added by `cutMathFont`, on math pages only, just before the stylesheet that declares the cut's face.

- **Preload:** `<link rel="preload" as="font" type="font/woff2" crossorigin>` for the cut.
- **Low-priority preload:** the same, with `fetchpriority="low"`.
- **Bytes** (`bytes-all.ts`, every page, public and private): +0.1 KB raw and +0.0 to 0.1 KB Brotli on each math page. Pages without math are byte-identical except for the build ID.

**Why it can't be free here:** one traced load of `/rsa-from-scratch/` on Slow 4G (`cutprobe.ts`).

- Without a preload, the browser already asks for the cut at ≈1.22 s, during the first layout. That is before the last render-blocking script arrives (≈1.35 s) and long before first paint (≈1.92 s). So no idle bandwidth is left to fill earlier: any earlier start shares the line with the stylesheets and render-blocking scripts.
- With the preload, the cut downloads from 0.17 s, the last script arrives at ≈1.62 s and first paint comes at ≈2.33 s.
- At Low priority the cut still takes a share of the line, so its download stretches from 0.17 s to ≈2.16 s, against ≈2.58 s without a preload.

**`font-display`:** every face uses `swap`, the cut's included. `swap` stays, because the alternatives don't make the cut arrive earlier and each cuts a feature:

- `block` hides formulas for up to 3 s and still relays them out when the cut arrives.
- `fallback` and `optional` draw formulas in another font on slow loads, and fetch the core for it.

**Speed, public** (`speed.ts`; mobile: Slow 4G and 4× CPU; n=16, median ms, Mann–Whitney p, p=0.000 unless shown). The two variants were measured in separate runs, each interleaved with its own `main` (`3d0e45b`) and `cc0e8e3`.

Owner:

| Metric | Preload vs `main` | Preload vs `cc0e8e3` | Low vs `main` | Low vs `cc0e8e3` |
| --- | --- | --- | --- | --- |
| FCP | 1914 → 2420 (+26.4%) | 1900 → 2420 (+27.4%) | 1904 → 2078 (+9.1%) | 1904 → 2078 (+9.1%) |
| TTI | 1671 → 2095 (+25.4%) | 1667 → 2095 (+25.7%) | 1668 → 1685 (p=0.20) | 1668 → 1685 (p=0.26) |
| Load | 2597 → 2554 (−1.6%) | 2646 → 2554 (−3.5%) | 2595 → 2504 (−3.5%, p=0.002) | 2644 → 2504 (−5.3%) |
| Fonts ready | 2753 → 2713 (−1.5%, p=0.007) | 2902 → 2713 (−6.5%) | 2756 → 2673 (−3.0%) | 2888 → 2673 (−7.4%) |
| Answer save | 250.5 → 249.1 (p=0.85) | 249.0 → 249.1 (p=0.85) | 252.1 → 248.6 (p=0.39) | 249.3 → 248.6 (p=0.99) |
| Layout | 710 → 554 (−22.0%) | 787 → 554 (−29.6%) | 711 → 698 (−1.9%, p=0.026) | 780 → 698 (−10.6%) |
| LoAF blocking | 1055 → 926 (−12.2%) | 1142 → 926 (−18.9%) | 1069 → 1057 (p=0.43) | 1142 → 1057 (−7.5%) |
| Long animation frames | 5 → 3 | 5 → 3 | 5 → 4 | 5 → 4 |
| Task time | 1700 → 1431 (−15.8%) | 1801 → 1431 (−20.5%) | 1715 → 1645 (−4.1%) | 1796 → 1645 (−8.4%) |

Visitor:

| Metric | Preload vs `main` | Preload vs `cc0e8e3` | Low vs `main` | Low vs `cc0e8e3` |
| --- | --- | --- | --- | --- |
| FCP | 1832 → 2346 (+28.1%) | 1828 → 2346 (+28.3%) | 1812 → 1992 (+9.9%) | 1824 → 1992 (+9.2%) |
| TTI | 1595 → 2024 (+26.9%) | 1592 → 2024 (+27.2%) | 1591 → 1608 (+1.1%, p=0.008) | 1599 → 1608 (p=0.08) |
| Load | 2574 → 2523 (−2.0%, p=0.022) | 2631 → 2523 (−4.1%) | 2578 → 2483 (−3.7%) | 2631 → 2483 (−5.6%) |
| Fonts ready | 2727 → 2705 (−0.8%, p=0.003) | 2874 → 2705 (−5.9%) | 2736 → 2640 (−3.5%) | 2880 → 2640 (−8.3%) |
| Answer save | 148.7 → 146.3 (p=0.39) | 145.3 → 146.3 (p=0.29) | 144.6 → 145.9 (+0.9%, p=0.020) | 144.1 → 145.9 (p=0.18) |
| Layout | 744 → 575 (−22.7%) | 783 → 575 (−26.5%) | 747 → 700 (p=0.24) | 802 → 700 (−12.7%) |
| LoAF blocking | 1027 → 870 (−15.3%) | 1075 → 870 (−19.1%) | 1015 → 986 (p=0.68) | 1088 → 986 (−9.4%) |
| Long animation frames | 5 → 3 | 5 → 3 | 5 → 4 | 5 → 4 |
| Task time | 1664 → 1412 (−15.1%) | 1728 → 1412 (−18.3%) | 1675 → 1580 (−5.7%, p=0.002) | 1733 → 1580 (−8.8%) |

The low-priority run against `cc0e8e3` also shows the owner's total blocking time up 6.5% and long-task time up 1.5% (p≤0.008).

**A page without math, the Library** (preload run, against `main`): every metric equal, p ≥ 0.12. FCP 566 → 564, TTI 576 → 576, load 728 → 729, fonts ready 767 → 767, layout 26.8 → 28.3, task time 169 → 170, the eye 33.2 → 33.3; no long animation frame blocks. Against `cc0e8e3`, every metric is equal too, p ≥ 0.07.

**Speed, private** (`pspeed.ts`, owner with empty state, the preload only; P1–P3 are the same pages as above, p=0.000 unless shown):

| Page | Against | FCP | TTI | Load | Fonts ready | Answer save | Layout | LoAF blocking | LoAFs | Task time |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| P1 | `main` | 1644 → 2158 (+31.3%) | 1450 → 1885 (+30.0%) | 1645 → 1915 (+16.4%) | 1866 → 2188 (+17.3%) | 319 → 316 (p=0.19) | 428 → 482 (+12.7%) | 598 → 649 (+8.5%) | 2 → 1 | 1040 → 1071 (+3.0%, p=0.004) |
| P1 | `cc0e8e3` | 1652 → 2158 (+30.6%) | 1462 → 1885 (+28.9%) | 1656 → 1915 (+15.7%) | 1878 → 2188 (+16.5%) | 311 → 316 (p=0.20) | 436 → 482 (+10.4%) | 609 → 649 (+6.5%, p=0.007) | 2 → 1 | 1048 → 1071 (p=0.07) |
| P2 | `main` | 1500 → 1820 (+21.3%) | 1358 → 1620 (+19.3%) | 1667 → 1640 (−1.6%) | 1818 → 1842 (+1.3%) | 308 → 301 (−2.2%, p=0.014) | 411 → 304 (−25.9%) | 504 → 393 (−22.0%, p=0.001) | 3 → 1 | 926 → 732 (−21.0%) |
| P2 | `cc0e8e3` | 1494 → 1820 (+21.8%) | 1354 → 1620 (+19.6%) | 1754 → 1640 (−6.5%) | 1905 → 1842 (−3.3%) | 312 → 301 (−3.4%, p=0.012) | 409 → 304 (−25.6%) | 502 → 393 (−21.7%) | 3 → 1 | 921 → 732 (−20.5%) |
| P3 | `main` | 1428 → 1772 (+24.1%) | 1311 → 1645 (+25.5%) | 1896 → 1830 (−3.5%) | 1996 → 1921 (−3.8%) | 302 → 297 (−1.5%, p=0.014) | 251 → 244 (−2.7%, p=0.038) | 267 → 290 (+8.7%) | 3 → 2 | 707 → 664 (−6.1%) |
| P3 | `cc0e8e3` | 1426 → 1772 (+24.3%) | 1309 → 1645 (+25.6%) | 1989 → 1830 (−8.0%) | 2089 → 1921 (−8.0%) | 295 → 297 (p=0.57) | 253 → 244 (−3.5%, p=0.016) | 272 → 290 (+6.5%, p=0.001) | 3 → 2 | 717 → 664 (−7.4%) |

The same run reproduces this ticket's earlier private result for `cc0e8e3` against `main`. FCP is equal and TTI within 1% (P1 +0.8%, p=0.014). Answer save is equal or better. Load and fonts ready are 4.6–5.2% slower on P2 and P3.

**Formula boxes** (`boxdiff`, desktop and phone, with the base measured twice as a noise control):

- Private, preload against `main` and against `cc0e8e3`: 3,700 formulas and 25,828 boxes on all 20 math pages, 0 box differences in both comparisons.
- Public, preload against `main` and against `cc0e8e3`: 14,136 boxes. Every case matches except, in each run, one case on `/catalog/started-over/` or `/catalog/attempt-switched/` that differs by 128 boxes with a changed page height.
- Four re-runs of those two pages showed the same difference moving between them and their viewports, and once in the noise control, where the base is compared with itself. Each of their four cases matched in at least two of the four re-runs.
- The low-priority variant's boxes weren't diffed: it only changes an attribute of a preload.

**Verdict:**

- **Preload:** (c), it hurts. It removes the layout regression and more on the public page and on P2. But FCP and TTI get worse by 19–31% on all five pages, and on P1 load, fonts ready and layout get worse too.
- **Low-priority preload:** (b), it helps partly. On the public page it brings layout and blocking back to `main`'s or better, with load and fonts ready faster than `main`. But FCP is +9 to 10% on both views. It wasn't measured on the private pages.
- Neither ships. The choice under **Unresolved** above stands.

**Not covered:** the harness serves HTTP/1.1, and Chrome's emulated throttling shares the line between requests whatever their priority. On the deployed site's HTTP/2 or HTTP/3, a low-priority preload could yield more to the render-blocking files. That hasn't been measured. Also not covered: Safari, Firefox, and unthrottled runs of the variants.

**Evidence:**

- Public: `/tmp/math-cut-preload/out/`, with `speed-public.json` (preload), `speed-low.json` (low priority), `stats-1.txt`, `cutprobe*.txt`, `bytes-*.txt` and `boxdiff-*`.
- Private: `/tmp/math-cut-preload-private/`, with `pspeed.json`, `bytes-*.txt` and `boxdiff-*`.
- Tools: this worktree's `.look/perf/`, the previous session's plus `cutprobe.ts`.
- The private builds and the clone they came from are removed after this comment.

### 2026-12-15: closed as wontfix

**The owner's decision:** drop the base set and keep `main`'s cut. The orchestrator recommended it, and the owner agreed in the orchestrator thread on 2026-12-15. The work allows no regression against `main`. The base set makes the cut 18–24 KB bigger on every math page, and the measurements above show that costs throttled phones main-thread work on the public artifact page. No preload variant removes that cost without making first paint worse.

- Nothing from this ticket lands. The implementation and the preload measurements stay on the unmerged branches `t3/math-cut-base-set` (`cc0e8e3`) and `t3/math-cut-preload` (`947e67e`).
- **What stays as it is:** 02's Unresolved item. Most new math artifacts still rename the cut, and returning readers download it again.
- **Why the cut came out bigger than estimated:** the orchestrator's 87.3 KB estimate in the Problem section left out Latin-1's letters. The implemented set kept them, so it measured 92.9 KB.
- **Worth knowing for a later attempt:** Temml writes `\perp` as ⟂, `-` as U+2212, `\varnothing` as ⌀ and `\dot` as U+02D9, and puts U+2061 after `\sin` and other operator names. A base set built from LaTeX's names misses them.
- **Not measured:** a low-priority preload over HTTP/2 or HTTP/3. Over HTTP/1.1 it cost 9–10% on first paint.
