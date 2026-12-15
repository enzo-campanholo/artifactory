# 01: Keep the eye's catalog page inside 320 px

Status: claimed
Blocked by: None (can start immediately)

Design-system work: run it in a local session with impeccable, after `PRODUCT.md` and `DESIGN.md`.

**Problem:** at a 320 px viewport, `/catalog/eye/` scrolls 4 px sideways. DESIGN.md allows no sideways page scroll from 320 px to 1920 px. The 2026-12-14 interface audit found it, and it reproduces at `11a8a93` and at `473f41d`. Measured at `473f41d`: `scrollWidth` 324 against a `clientWidth` of 320, and every figure in the "Alive" row (its eye stage, its running head and its caption) spans 20 to 324 px. Evidence: `.look/sideways-scroll/repro-before.json`.

**What to build:** the eye's catalog page holds inside the viewport from 320 px up, at 100% and 200% text, and looks the same as before at every width that didn't scroll.

- [ ] At 320 px, `document.documentElement.scrollWidth` equals `clientWidth` on `/catalog/eye/`, and nothing on it runs past the viewport.
- [ ] The page has no sideways scroll at any width from 320 px to 1920 px, at 100% and 200% text.
- [ ] Before and after screenshots of the catalog pages are pixel-identical at 393, 768, 1280 and 1920 px, and the 320 px change stays on this page.
- [ ] A regression test sits at an existing seam, or the closing comment says why none fits.

## Comments

### 2026-12-15: approved

**Approved:** the owner approved fixing both sideways-scroll bugs the 2026-12-14 interface audit found, as relayed by the orchestrator thread's brief to this implementation agent on 2026-12-15. Scope: this ticket and [02](02-keep-the-sample-s-stage-inside-the-column-at-200-text.md), plus any other sideways scroll a sweep finds with the same cause; any other cause gets its own ticket.
