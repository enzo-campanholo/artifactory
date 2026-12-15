# 05: Keep the phone bar's button inside the screen at 200% text

Status: resolved
Blocked by: None (can start immediately)

Design-system work: run it in a local session with impeccable, after `PRODUCT.md` and `DESIGN.md`.

**Problem:** with the browser's text size at 200%, the phone bar's Next question button runs into the right gutter and past the screen's edge, and the bar's contents and position ("Contents · 1 of 11") shrink to nothing. Measured with the bar slid in (`.look/sideways-scroll/evidence/others/bar-*.png`): on the sample at 320 px the button spans 72 to 356 px; on `/catalog/saved-right/` it spans 72 to 418 px at 320, 400 and 420 px, and the left part is 0 px wide in every case. The bar is fixed, so the page doesn't scroll sideways, but part of the button and all of the position are lost. The sweep for [01](01-keep-the-eye-catalog-page-inside-320-px.md) and [02](02-keep-the-sample-s-stage-inside-the-column-at-200-text.md) found it as elements past the edge with no scroll, from 320 px to 400 px on the question-state pages and to 340 px on the sample, on `473f41d` and on their fix alike.

**Cause:** not yet traced to its rule; the button keeps its one-line label ("Next: End of the page") and the bar gives it the room the contents need. What the bar should drop or wrap when both don't fit is a layout choice for the owner.

**What to build:** at 200% text the bar keeps both its parts usable and inside the screen from 320 px up, with nothing changed at 100% text.

- [x] At 200% text, with the bar slid in, the button and the contents both sit inside the screen at 320 to 1023 px.
- [x] At 100% text, the bar is pixel-identical at 320 and 393 px.
- [x] DESIGN.md › Layout › Phone says what the bar does when its parts don't fit.

## Comments

### 2026-12-15: approved

**Approved** (the orchestrator's design call, delegated by the owner, in its brief to this session, thread `11d25e9d-4a87-4999-ba7d-33fecc521dca`, 2026-12-15, item 05): at 200% text, Next question stays inside the screen and the position stays readable, the layout chosen with impeccable inside DESIGN.md's phone bar rules (the position may wrap, or the bar take two lines). The bar is fixed, so the button's right edge is measured against the viewport, not the page's scroll width. Nothing may change at 100% text. Scope: `.artifact-bar` and `.artifact-bar-contents` in `ArtifactFrame.astro`, and DESIGN.md › Layout › Phone.

### 2026-12-15: resolved

**Cause:** Next question is `flex: none; white-space: nowrap`, and the contents button (`min-inline-size: 0`, ellipsis) gives way to it. At 32 px Next's one-line label ("End of the page" plus its icon and padding, 346 px) is wider than the bar's line on a narrow screen. The position shrank to 0 and the button ran past the screen's edge.

**Result:** fixed in `3565b00`, designed with impeccable inside DESIGN.md's phone bar rules. Below `@media (width < 20rem)`, which only a large default font reaches (320 px is exactly 20rem at 16 px), the bar takes two lines:
- the contents and position whole on the first line, wrapping if they must;
- Next question on the right of the second line, free to shrink, its label wrapping inside its box (it already balances).

`--artifact-bar-size`, which sets the page's bottom padding and scroll padding, grows by one `--target` there too. At 100% text nothing changes. DESIGN.md › Layout › Phone says what the bar does.

**Validation:** measured with the bar slid in, against the viewport. The evidence is untracked in `.look/sideways-scroll-2/`, under `report.md`.
- 200% text, before: Next spans 72–356 px on a 320 px screen (the sample) and 72–418 px at 320 and 400 px (`saved-right`), with the position 0 px wide.
- 200% text, after: Next spans 40–280 and 40–360 px, and the position is 240 and 320 px wide and whole (`evidence/05-bar_*-after.png`).
- The sweep finds no element past the screen's edge from 320 to 1920 px on any page.
- 100% text: the slid-in bar is pixel-identical at 320, 393 and 768 px on the sample, `saved-right` and `many-questions` (`pixdiff-extra.json`).
- `scripts/heavy pnpm check` runs on the commit that carries this comment.

**Decisions:** [approved](#2026-12-15-approved).

**Left:**
- From 640 px up at 200% the bar is the 100% layout at half the width, so the position gives way to Next question with an ellipsis where both don't fit, as DESIGN.md has it on the narrowest phones at 100%.
- Where Next's label wraps to two lines (`saved-right` at 320 px: a 261 px bar against 220 px reserved), the reserved bar size is 41 px short. The bar slides out as the owner scrolls down, so it covers no more than that strip while shown.
