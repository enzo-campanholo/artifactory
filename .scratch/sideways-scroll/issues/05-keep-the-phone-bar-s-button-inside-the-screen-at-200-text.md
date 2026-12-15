# 05: Keep the phone bar's button inside the screen at 200% text

Status: claimed
Blocked by: None (can start immediately)

Design-system work: run it in a local session with impeccable, after `PRODUCT.md` and `DESIGN.md`.

**Problem:** with the browser's text size at 200%, the phone bar's Next question button runs into the right gutter and past the screen's edge, and the bar's contents and position ("Contents · 1 of 11") shrink to nothing. Measured with the bar slid in (`.look/sideways-scroll/evidence/others/bar-*.png`): on the sample at 320 px the button spans 72 to 356 px; on `/catalog/saved-right/` it spans 72 to 418 px at 320, 400 and 420 px, and the left part is 0 px wide in every case. The bar is fixed, so the page doesn't scroll sideways, but part of the button and all of the position are lost. The sweep for [01](01-keep-the-eye-catalog-page-inside-320-px.md) and [02](02-keep-the-sample-s-stage-inside-the-column-at-200-text.md) found it as elements past the edge with no scroll, from 320 px to 400 px on the question-state pages and to 340 px on the sample, on `473f41d` and on their fix alike.

**Cause:** not yet traced to its rule; the button keeps its one-line label ("Next: End of the page") and the bar gives it the room the contents need. What the bar should drop or wrap when both don't fit is a layout choice for the owner.

**What to build:** at 200% text the bar keeps both its parts usable and inside the screen from 320 px up, with nothing changed at 100% text.

- [ ] At 200% text, with the bar slid in, the button and the contents both sit inside the screen at 320 to 1023 px.
- [ ] At 100% text, the bar is pixel-identical at 320 and 393 px.
- [ ] DESIGN.md › Layout › Phone says what the bar does when its parts don't fit.

## Comments

### 2026-12-15: approved

**Approved** (the orchestrator's design call, delegated by the owner, in its brief to this session, thread `11d25e9d-4a87-4999-ba7d-33fecc521dca`, 2026-12-15, item 05): at 200% text, Next question stays inside the screen and the position stays readable, the layout chosen with impeccable inside DESIGN.md's phone bar rules (the position may wrap, or the bar take two lines). The bar is fixed, so the button's right edge is measured against the viewport, not the page's scroll width. Nothing may change at 100% text. Scope: `.artifact-bar` and `.artifact-bar-contents` in `ArtifactFrame.astro`, and DESIGN.md › Layout › Phone.
