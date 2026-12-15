# 02: Keep the sample's Stage inside the column at 200% text

Status: resolved
Blocked by: None (can start immediately)

Design-system work: run it in a local session with impeccable, after `PRODUCT.md` and `DESIGN.md`.

**Problem:** with the browser's text size at 200% (a 32 px default font, not page zoom), the sample artifact (`/rsa-from-scratch/`) scrolls sideways at 320 to 360 px viewports. DESIGN.md allows no sideways page scroll from 320 px to 1920 px. The 2026-12-14 interface audit found it, and it reproduces at `11a8a93` and at `473f41d`. Measured at `473f41d`: 61 px at 320 px, 41 px at 340 px and 21 px at 360 px (`scrollWidth` 381 each time). The elements past the edge are the "Make a key pair and send a message" Stage's legend, fields and step row: the arrow buttons span 293 to 381 px at 360 px. Evidence: `.look/sideways-scroll/repro-before.json`.

**What to build:** a Stage's controls, and a Stepper's, hold inside the text column at every width from 320 px up, at 100% and 200% text, without changing how they look at 100% text.

- [x] At 200% text, the sample has no sideways scroll from 320 px to 1920 px, and its Stage controls stay inside the text column.
- [x] At 100% text, before and after screenshots of the sample, the Library and the catalog pages are pixel-identical at 320, 393, 768, 1280 and 1920 px.
- [x] The ticket names the components the fix reaches beyond the Stage and checks at least one of them on its catalog page.
- [x] A regression test sits at an existing seam, or the closing comment says why none fits.

## Comments

### 2026-12-15: approved

**Approved:** the owner approved fixing both sideways-scroll bugs the 2026-12-14 interface audit found, as relayed by the orchestrator thread's brief to this implementation agent on 2026-12-15. Scope: this ticket and [01](01-keep-the-eye-catalog-page-inside-320-px.md), plus any other sideways scroll a sweep finds with the same cause; any other cause gets its own ticket.

### 2026-12-15: resolved

**Result:** a step row (`.step-controls` in `page.css`: the counter and caption, then two 2.75rem arrows) can't be narrower than its caption's longest word plus both arrows. In a Stage, the controls are a grid with one auto track, and the row's minimum widened that track, carrying the legend, the fields and the arrows past the column: at 200% text, "exponent," (125 px) plus 216 px of arrows and gaps made 341 px in a 240 px column. Even at 393 px, where the page didn't scroll, the caption was one word per line and the arrows stood in the gutter.

The row is now an inline-size container (`step-row`), so its content never widens it, and below 15rem the caption takes the row's whole line and both arrows sit under it, on the right. The threshold is in rem, so it follows the text size: at a 16 px default font no row from 320 px up is under 17rem (the narrowest measured is 17.5rem, the column at 320 px), so nothing changes at 100% text. Above 15rem the caption keeps at least 8.25rem beside the arrows. DESIGN.md › Stepper says so.

A first version (`3d65281`) let each arrow wrap on its own. Its after shots showed the arrows split where the caption's longest word left room for one ("<" beside the caption, ">" alone under it at the left), on a Stepper too. `2f604f6` replaced it.

**Shared part:** `page.css`'s step row draws the Stage's and every Stepper's controls. Checked on the sample's Stages and Steppers, `/catalog/`'s five Steppers (D2, figure, two one-block code and one block per step), `/catalog/stage/` and `/catalog/mepa/`: identical at 100% text at all five widths, and at 200% text a Stepper at 320 px now sets its caption on one line with both arrows under it (`evidence/catalog-stepper-320-200-{before,after}-*.png`), where before the caption was squeezed beside them.

**Commits:** `3d65281`, `2f604f6`.

**Validation:**

- `repro-before.json`: 61, 41 and 21 px at 320, 340 and 360 px. `repro-after.json`: 0 at each.
- Sweep (`sweep-before.json`, `sweep-after.json`), 25 pages, 320 to 1920 px every 20 px, at 100% and 200% text: the sample, `/catalog/stage/` (89 px at 320 before) and `/catalog/mepa/` (37 px at 320 before) hold at every width at both sizes. On the sample at 200%, the phone bar's button still sits past the edge at 320 and 340 px with no scroll; that has another cause ([05](05-keep-the-phone-bar-s-button-inside-the-screen-at-200-text.md)).
- Pixel diff at 100% text (`pixdiff.json`): every screen of the sample, the Library, the drafts page and the catalog pages with a step row is identical at 320, 393, 768, 1280 and 1920 px; the only changed screens are this round's eye fix ([01](01-keep-the-eye-catalog-page-inside-320-px.md)) and noise on three question-state pages with no step row (`pixdiff-noise-before-vs-before.json` shows the same noise between two captures of one build).
- Before and after at 200%: `evidence/sample-stage-{320,360,393}-200-{before,after}-*.png`, `evidence/catalog-stage-320-200-*`; wide, unchanged: `evidence/sample-stage-1280-200-after-1.png`.

**Regression test:** none fits cleanly, for the reason [01's closing comment](01-keep-the-eye-catalog-page-inside-320-px.md#2026-12-15-resolved) gives: only `verify-browser.ts`'s opt-in acceptance lays a page out, and covering this there means a new reflow case in that CLI's contract. `tests/stepping` drives the step row under happy-dom, which applies none of the page's stylesheets.

**Evidence** is local and untracked, in `/home/isolino/.t3/worktrees/artifactory-oss/t3-fbeccba5-b4ef729ed263a301/.look/sideways-scroll/`: `report.md` first.
