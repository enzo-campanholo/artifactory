# 02: Keep the sample's Stage inside the column at 200% text

Status: claimed
Blocked by: None (can start immediately)

Design-system work: run it in a local session with impeccable, after `PRODUCT.md` and `DESIGN.md`.

**Problem:** with the browser's text size at 200% (a 32 px default font, not page zoom), the sample artifact (`/rsa-from-scratch/`) scrolls sideways at 320 to 360 px viewports. DESIGN.md allows no sideways page scroll from 320 px to 1920 px. The 2026-12-14 interface audit found it, and it reproduces at `11a8a93` and at `473f41d`. Measured at `473f41d`: 61 px at 320 px, 41 px at 340 px and 21 px at 360 px (`scrollWidth` 381 each time). The elements past the edge are the "Make a key pair and send a message" Stage's legend, fields and step row: the arrow buttons span 293 to 381 px at 360 px. Evidence: `.look/sideways-scroll/repro-before.json`.

**What to build:** a Stage's controls, and a Stepper's, hold inside the text column at every width from 320 px up, at 100% and 200% text, without changing how they look at 100% text.

- [ ] At 200% text, the sample has no sideways scroll from 320 px to 1920 px, and its Stage controls stay inside the text column.
- [ ] At 100% text, before and after screenshots of the sample, the Library and the catalog pages are pixel-identical at 320, 393, 768, 1280 and 1920 px.
- [ ] The ticket names the components the fix reaches beyond the Stage and checks at least one of them on its catalog page.
- [ ] A regression test sits at an existing seam, or the closing comment says why none fits.

## Comments

### 2026-12-15: approved

**Approved:** the owner approved fixing both sideways-scroll bugs the 2026-12-14 interface audit found, as relayed by the orchestrator thread's brief to this implementation agent on 2026-12-15. Scope: this ticket and [01](01-keep-the-eye-catalog-page-inside-320-px.md), plus any other sideways scroll a sweep finds with the same cause; any other cause gets its own ticket.
