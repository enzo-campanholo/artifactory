# 01: Print the margin's numbers on a wide page

Status: resolved
Blocked by: None (can start immediately)

Design-system work: run it in a local session with impeccable, after `PRODUCT.md` and `DESIGN.md`.

**Problem:** a printed page whose content box is 64rem or wider, such as A4 landscape (about 1047 px with Chrome's default margins), matches the frame's desktop rule, `@media (width >= 64rem)` in `design-system/src/ArtifactFrame.astro`. That rule hangs section, h3, clause and statement-label numbers `--hang` left of the text edge. In print, `.artifact` is `display: block; padding: 0`, so the text edge is the page's content edge and every number falls outside it. On the sample (`/rsa-from-scratch/`) emulated as print at 1047 px, the numbers are cut off entirely: "Breaking the toy" prints without its "10", and its first paragraph without "10.1". Narrower pages, such as A4 portrait, take the phone's inline numbers and print correctly. This was found while reviewing section-number alignment (`1bcd261`). The old rule hung the numbers 52 px out and lost them the same way, so it predates that change.

**What to build:** every number in the margin prints on a page of any width, on its text's baseline, the same way at every print width.

- [x] On the sample printed in A4 landscape, every section, clause and statement-label number prints whole, beside its own text.
- [x] A4 portrait and US Letter, in both orientations, print as they do today, or the same way as A4 landscape if the fix makes one print layout.
- [x] The screen at 393 px, 1100 px and 1440 px is unchanged.
- [x] DESIGN.md's Layout › Print says where numbers go on a printed page.

## Comments

### 2026-12-14: approved

**Approved:** the owner asked, in the orchestrator thread on 2026-12-14, for a better interface that keeps its direction ([spec](../../stable-fast-better/spec.md), workstream 2), and the orchestrator brought this ticket into that work, phase B. Scope: this ticket's checklist only.

### 2026-12-14: resolved

**Result:** the rule that hangs section, h3, clause and statement-label numbers `--hang` left of the text edge now applies on screen only, so on paper of any width they sit inline before their text at a 2.125rem minimum, as on a phone: one print layout. DESIGN.md › Layout › Print says so.

**Commits:** `3316abb`.

**Validation:** `probe-numbers-{before,after}.json` reads each number's `::before`: on screen at 393, 1100 and 1440 px every property is unchanged; printed at 1047 px (A4 landscape) the numbers went from hung (`relative`, -24px, 0 wide, cut off) to inline (`static`, 34px), the same as at 718 px (A4 portrait). US Letter portrait (750 px) and landscape (980 px) already printed inline and still do, with only ticket 05's rewraps in the diff.

**Before and after:** `pairs/sample-print-1047-300-800.png`; `before|after/sample-print-{718,750,980,1047}.png`, `sample-print-1047-dark.png` (a dark theme choice prints light), `catalog-print-{718,1047}.png`, `stage-print-*.png`.

**Evidence** is local and untracked, in `/home/isolino/.t3/worktrees/artifactory-oss/t3-e12d844b-91aa7fb4fff50175/.look/ui-polish/`: `before/` and `after/` hold the same shots of a build of the commit before this work (`11a8a93`, kept as `dist-before/`) and of this branch, `pairs/` before-and-after crops, and `probe-*.json` the measurements. The build included 21 throwaway pt-BR placeholder artifacts (19 Library rows, 3 drafts, a public 12-section, 13-question artifact and its draft twin), written by `tools/placeholders.mjs` and deleted before the check; none was committed. `tools/diff.mjs` compared every pair pixel by pixel, and every changed band was traced to one of this round's tickets.
