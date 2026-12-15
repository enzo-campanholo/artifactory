# 02: Keep the artifact's running head on one line at 320 px

Status: resolved
Blocked by: None (can start immediately)

Design-system work: run it in a local session with impeccable, after `PRODUCT.md` and `DESIGN.md`.

**Problem:** at 320 px, the reflow floor, the artifact's running head breaks onto two lines: the size ("11 sections · 13 questions") wraps under the back link, so the running head loses the one height DESIGN.md gives it on every page and the eye is no longer centred between its neighbours. Evidence: `.look/ui-audit/audit/artifact-320-light.png` in the phase A worktree.

**What to build:** the running head keeps its one line at every width from 320 px up, in English and pt-BR, on the owner's form, a draft and a visitor's form, without losing what the size tells the owner.

- [x] At 320 px the running head is one line, 2.125rem to the foot of its rule, on the sample in English and on a pt-BR artifact, its draft and its visitor's form.
- [x] At 393 px and 1280 px, the running head is unchanged.
- [x] Nothing the size says is lost to a screen reader or to print.
- [x] Checked at zoom 200% and in dark.

## Comments

### 2026-12-14: approved

**Approved:** the owner asked, in the orchestrator thread on 2026-12-14, for a better interface that keeps its direction ([spec](../../stable-fast-better/spec.md), workstream 2). This item is audit item 2 of the [spec's "interface, phase A" comment](../../stable-fast-better/spec.md#2026-12-14-interface-phase-a-audit-and-prototypes), one of the items that need no choice from the owner, so the orchestrator approved it for phase B. Scope: this ticket's checklist only.

### 2026-12-14: resolved

**Result:** the size is written with no-break spaces inside each count, so it may break only after its " · ". `.artifact-size` is one line tall, clips what overflows and aligns its last line to the bottom, so where the running head can't hold all of it, the visible line is the questions ("13 questões") and the sections, which the folded contents line right under the masthead repeats, are clipped above. The clipped text stays in the page, so screen readers read the whole size, and print, always wider, shows it whole. The size has a flex base of 0 and grows to its whole width, so it gives way before the running head wraps; the running head still wraps where even the questions can't stand beside the back link and the eye. The interface review caught that the first version (`938909b`) had dropped that wrap, which with a large default font on a narrow phone would have pushed the running head past the column; `bb5f67f` restored it.

The one loss: an artifact of exactly two sections with questions has no folded contents, so at 320 px its "2 sections" is clipped with nothing repeating it; its two section headings are on the page.

**Commits:** `938909b`, `bb5f67f`.

**Validation:** `probe-head-before.json`: the running head was 53 px from 300 to 340 px in English and to 360 px in pt-BR (owner, draft and visitor). After (`probe-sweep.json`), it is 34 px at all 34 widths from 320 to 1440 px on the sample, the pt-BR artifact and its draft, with no sideways scroll. `probe-stress.json`, with sizes injected up to "100 seções · 120 questões": one line at 300 px and up. `probe-textzoom-{before,after}.json`: at a 125 to 200% default font, never taller than before and no new sideways scroll. Zoom 200% (`*-zoom200.png`) is identical; 393 px and 1280 px tops are identical in light and dark.

**Before and after:** `pairs/sample-top-320-light-0-140.png`, `pairs/draft-top-320-0-140.png`, `pairs/pt-visitor-top-320-0-200.png`, `after/stress/stack.png`.

**Evidence** is local and untracked, in `/home/isolino/.t3/worktrees/artifactory-oss/t3-e12d844b-91aa7fb4fff50175/.look/ui-polish/`: `before/` and `after/` hold the same shots of a build of the commit before this work (`11a8a93`) and of this branch, `pairs/` before-and-after crops, and `probe-*.json` the measurements. The build included 21 throwaway pt-BR placeholder artifacts (19 Library rows, 3 drafts, a public 12-section, 13-question artifact and its draft twin), written by a throwaway script and deleted before the check; none was committed. A pixel diff of every pair, and every changed band was traced to one of this round's tickets.

### 2026-12-14: review fixes

**Findings (independent review, accepted by the orchestrator):**

1. At 320 px an artifact of one or two sections with questions lost its section count: it has no folded contents to give it (they need three sections), so "1 seção" or "2 sections" was clipped with nothing showing it.
2. Where the size clipped, its box still took the width the whole size would want, so the eye sat off-centre between the back link and the questions it showed: 21 px on the sample at 320 px, 33 px on the pt-BR artifact at 360 px (`probe-centre-review-before.json`).

**Fix** (commit `dcfa0a7`):

- `.artifact-size` clips only on an artifact with the folded contents and questions (`data-clips`). An artifact of one or two sections keeps its whole size: where it doesn't fit, it wraps whole under the back link and the eye, as every artifact's did before `938909b`. This replaces the "one loss" in the resolved comment above, and DESIGN.md › Navigation › Running head says so.
- Where the size clips, the frame's script measures the line it shows and sets `--artifact-size-shown` to that width, as the size's minimum and maximum width on screen, so the size takes only that line and the space either side of the eye is even. It runs again on every resize of the running head and once the fonts load, and clears the width where the whole size fits. Print ignores it and shows the whole size.

**Trade-off left:** at 300 to 340 px a one- or two-section artifact's running head is two lines again (53 px), as before this ticket; the checklist's pages, which all have the folded contents, keep one line. Keeping one line there would need another place for the section count, a choice for the owner if they want it.

**Validation:**

- `probe-centre-review-after.json`, at 300 to 1280 px on the sample, the pt-BR artifact (owner and visitor), its draft and the three short artifacts: every running head that clips is 34 px with the eye centred to the pixel; every short artifact shows its whole size.
- The script's width is set only where the size clips (`var.mjs` check: none at 393 px, 75 px for "13 questões" at 320 and 360 px).
- `probe-sweep-review-after.json`: 34 widths on the same pages as before, clean, the running head 34 px throughout, apart from `/catalog/eye/`'s 4 px at 320 px, also there at `11a8a93`. `probe-textzoom-review-after.json` matches the first round's. Print and zoom 200% are pixel-identical.

**Before and after:** `pairs/review-head-sample-320-0-end.png`, `pairs/review-head-pt-360-0-end.png`, `pairs/review-head-pt-320-0-end.png`, `pairs/review-head-one-320-0-end.png`, `pairs/review-head-one-visitor-320-0-end.png`, `pairs/review-head-two-320-0-end.png`, `pairs/review-head-two-en-320-0-end.png`, `pairs/review-draft-top-320-0-60.png`.

Evidence is local and untracked, in `/home/isolino/.t3/worktrees/artifactory-oss/t3-e12d844b-91aa7fb4fff50175/.look/ui-polish/`: `review-before/` (this branch at `a2630c4`, before these fixes) and `review-after/` hold the same 122 shots, `pairs/review-*` before-and-after crops, `pairs/11a8a93-vs-review-*` crops against the commit before this round's work, and `probe-*-review-*.json` the measurements. The builds included 24 throwaway placeholder artifacts, those of the first evidence plus a pt-BR one-section, a pt-BR two-section and an English two-section artifact with questions, deleted before the check and never committed. A pixel diff of every pair: every shot at 393 px and wider is identical, but for the two below and `d2-sample-diagram-393-light`, where only the fixed bottom bar over the crop differs (the full 393 px page is identical).

### 2026-12-15: the owner's answer on short artifacts

**Approved:** a one- or two-section artifact keeps the two-line running head at 300 to 340 px, with its section count whole. The owner, relayed through another T3 thread, left it to the orchestrator's design judgment; the count is worth more on those pages than the 19 px, and nothing else on the page moves.
