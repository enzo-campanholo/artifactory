# 04: Give a step's caption the caption leading on a phone

Status: resolved
Blocked by: None (can start immediately)

Design-system work: run it in a local session with impeccable, after `PRODUCT.md` and `DESIGN.md`.

**Problem:** below 64rem, `page.css`'s `.step-where` sets `line-height: 1.25` on the whole step row, so a step's caption, set in the book face, wraps at 1.25 when it runs to two lines or more. Text that wraps wants at least 1.4. The shared part reaches the `Stepper` and the `Stage`. Evidence: `.look/ui-audit/audit/artifact-stepper-393-light.png` in the phase A worktree.

**What to build:** on a phone, a step's caption wraps at the caption leading (`--line-height-caption`, 1.4), while the counter keeps its tight line over it.

- [x] On a phone, a Stepper's and a Stage's step caption wraps at 1.4.
- [x] The counter, and the row on a desktop, are unchanged.
- [x] `page.css` is a shared part: the Stepper's and the Stage's catalog pages are both checked at 393 px and 1280 px, light and dark, in English and pt-BR.

## Comments

### 2026-12-14: approved

**Approved:** the owner asked, in the orchestrator thread on 2026-12-14, for a better interface that keeps its direction ([spec](../../stable-fast-better/spec.md), workstream 2). This item is audit item 4 of the [spec's "interface, phase A" comment](../../stable-fast-better/spec.md#2026-12-14-interface-phase-a-audit-and-prototypes), one of the items that need no choice from the owner, so the orchestrator approved it for phase B. Scope: this ticket's checklist only.

### 2026-12-14: resolved

**Result:** below 64rem, `.step-where` sets `--line-height-caption` (1.4) and `.step-where > .step-counter` keeps 1.25, so the counter stays tight over a caption that wraps at 1.4.

**Shared part:** `page.css`'s step row reaches the `Stepper` and the `Stage`; both were checked: the Stage catalog page, the MEPA page (an English and a pt-BR Stage) and the sample's Steppers, at 393 px and 1280 px, light and dark. At 1280 px the Stage and Stepper rows are unchanged (`stage-full-1280-*`, `mepa-full-1280-*` identical).

**Commits:** `f363cd4`.

**Before and after:** `pairs/stage-full-393-light-2380-2900.png`; `before|after/stage-full-393-{light,dark}.png`, `mepa-full-393-{light,dark}.png`, `sample-full-393-{light,dark}.png`.

**Evidence** is local and untracked, in `/home/isolino/.t3/worktrees/artifactory-oss/t3-e12d844b-91aa7fb4fff50175/.look/ui-polish/`: `before/` and `after/` hold the same shots of a build of the commit before this work (`11a8a93`, kept as `dist-before/`) and of this branch, `pairs/` before-and-after crops, and `probe-*.json` the measurements. The build included 21 throwaway pt-BR placeholder artifacts (19 Library rows, 3 drafts, a public 12-section, 13-question artifact and its draft twin), written by `tools/placeholders.mjs` and deleted before the check; none was committed. `tools/diff.mjs` compared every pair pixel by pixel, and every changed band was traced to one of this round's tickets.
