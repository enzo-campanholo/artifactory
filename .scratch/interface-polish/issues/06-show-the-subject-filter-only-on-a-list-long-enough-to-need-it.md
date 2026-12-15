# 06: Show the subject filter only on a list long enough to need it

Status: resolved
Blocked by: None (can start immediately)

Design-system work: run it in a local session with impeccable, after `PRODUCT.md` and `DESIGN.md`.

**Problem:** the subject filter shows whenever a list holds more than one subject, so a drafts page with three rows gets a filter and a count as wide as the list. On a list that short the owner sees every row at once and the filter only pushes them down. Evidence: `.look/ui-audit/audit/drafts-393-light.png` in the phase A worktree.

**What to build:** the Library and the drafts page show the filter only when their list is long enough to need it, at a threshold this ticket decides and records.

- [x] The threshold is decided from what fits on the target phone's first screen, and recorded in a comment here and in DESIGN.md.
- [x] Below it, the page shows no filter and no count, and the rows start where the filter stood; at and above it, the page is unchanged.
- [x] A `?subject=` link on a page without the filter shows every row, as an unknown subject does today.
- [x] Seam 1 covers both sides of the threshold.
- [x] Checked at 320 px, 393 px and 1280 px, light and dark.

## Comments

### 2026-12-14: approved

**Approved:** the owner asked, in the orchestrator thread on 2026-12-14, for a better interface that keeps its direction ([spec](../../stable-fast-better/spec.md), workstream 2). This item is audit item 8 of the [spec's "interface, phase A" comment](../../stable-fast-better/spec.md#2026-12-14-interface-phase-a-audit-and-prototypes), one of the items that need no choice from the owner, so the orchestrator approved it for phase B. Scope: this ticket's checklist only.

### 2026-12-14: resolved

**Decision (threshold):** the filter and its count show when the list holds more than one subject and **seven rows or more**. Measured on the 393 × 852 phone (`probe-rows-after.json`): rows are 86 px with a one-line title and 115 or 143 px with two or three, and under the filter the first screen holds five whole rows of a mixed list; without the filter (about 60 px, from the list starting at 230 px with it) it holds one more, and seven when every title takes one line, so about six. A list of six or fewer is seen whole, so a filter only pushes it down; from seven, some rows are off the first screen and narrowing by subject earns its line. A 1280 × 900 desktop shows seven under the filter. Recorded in DESIGN.md › Navigation › Library and drafts page and in `LibraryLayout`'s doc comment. The owner may prefer another number; it is one constant in `LibraryLayout.astro`.

**Result:** below the threshold the page renders neither the filter, its count nor its inline script, so the rows start under the heading, and a `?subject=` link shows every row. At and above it, the page is unchanged: the 19-row Library is pixel-identical at 320, 393 and 1280 px, light and dark.

**Commits:** `619358c`.

**Tests:** seam 1's "offers All and only the subjects in use as subject filters on a list of seven rows or more, and no filter on a shorter one": the fixture Library (7 rows, 4 subjects) keeps its filter, and the drafts page (2 rows, 2 subjects) has no select and no count.

**Before and after:** `pairs/drafts-393-light-0-520.png`; `before|after/drafts-{320,393,1280}-*.png`, `library-*.png`.

**Evidence** is local and untracked, in `/home/isolino/.t3/worktrees/artifactory-oss/t3-e12d844b-91aa7fb4fff50175/.look/ui-polish/`: `before/` and `after/` hold the same shots of a build of the commit before this work (`11a8a93`, kept as `dist-before/`) and of this branch, `pairs/` before-and-after crops, and `probe-*.json` the measurements. The build included 21 throwaway pt-BR placeholder artifacts (19 Library rows, 3 drafts, a public 12-section, 13-question artifact and its draft twin), written by `tools/placeholders.mjs` and deleted before the check; none was committed. `tools/diff.mjs` compared every pair pixel by pixel, and every changed band was traced to one of this round's tickets.
