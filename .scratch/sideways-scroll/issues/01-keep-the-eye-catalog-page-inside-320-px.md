# 01: Keep the eye's catalog page inside 320 px

Status: resolved
Blocked by: None (can start immediately)

Design-system work: run it in a local session with impeccable, after `PRODUCT.md` and `DESIGN.md`.

**Problem:** at a 320 px viewport, `/catalog/eye/` scrolls 4 px sideways. DESIGN.md allows no sideways page scroll from 320 px to 1920 px. The 2026-12-14 interface audit found it, and it reproduces at `11a8a93` and at `473f41d`. Measured at `473f41d`: `scrollWidth` 324 against a `clientWidth` of 320, and every figure in the "Alive" row (its eye stage, its running head and its caption) spans 20 to 324 px. Evidence: `.look/sideways-scroll/repro-before.json`.

**What to build:** the eye's catalog page holds inside the viewport from 320 px up, at 100% and 200% text, and looks the same as before at every width that didn't scroll.

- [x] At 320 px, `document.documentElement.scrollWidth` equals `clientWidth` on `/catalog/eye/`, and nothing on it runs past the viewport.
- [x] The page has no sideways scroll at any width from 320 px to 1920 px, at 100% and 200% text.
- [x] Before and after screenshots of the catalog pages are pixel-identical at 393, 768, 1280 and 1920 px, and the 320 px change stays on this page.
- [x] A regression test sits at an existing seam, or the closing comment says why none fits.

## Comments

### 2026-12-15: approved

**Approved:** the owner approved fixing both sideways-scroll bugs the 2026-12-14 interface audit found, as relayed by the orchestrator thread's brief to this implementation agent on 2026-12-15. Scope: this ticket and [02](02-keep-the-sample-s-stage-inside-the-column-at-200-text.md), plus any other sideways scroll a sweep finds with the same cause; any other cause gets its own ticket.

### 2026-12-15: resolved

**Result:** the "Alive" row's grid had `minmax(19rem, 1fr)` tracks and the pose rows `minmax(15rem, 1fr)`. A track can't go below its minimum, so at 320 px, with a 280 px column, the one track was 304 px and every figure in it ran 4 px past the screen; at 200% text, 19rem is 608 px, and the page scrolled 328 px at 320 px and on to 640 px. Each minimum is now `min(19rem, 100%)` (`min(15rem, 100%)`), so a column narrower than the minimum takes one track as wide as itself, and the layout where the minimum fits is the same. The fix stays inside this catalog page; no shared part changes.

**Commit:** `3d65281`.

**Validation:**

- `repro-before.json`: `scrollWidth` 324 on a `clientWidth` of 320. `repro-after.json`: 320 on 320, nothing past the edge.
- Sweep, 25 pages from 320 to 1920 px every 20 px at 100% and 200% text (`sweep-before.json`, `sweep-after.json`): this page holds at every width at both sizes.
- Pixel diff of 902 viewport screens at 320, 393, 768, 1280 and 1920 px, 100% text (`pixdiff.json`): the only change this fix makes is `catalog_eye-320-001` to `-003`; this page is identical at the other four widths. The report lists the noise on three question-state pages, which two captures of the same build show too.
- Before and after: `evidence/eye-320-100-{before,after}-0.png`, `evidence/eye-320-200-{before,after}-*.png`.

**Regression test:** none fits cleanly. Seams 1 to 5 run under happy-dom or against the build's output, and neither lays a page out, so none can measure a sideways scroll. The one seam with a real browser is `scripts/verify-browser.ts`'s opt-in acceptance (`ARTIFACTORY_BROWSER_ACCEPTANCE=1`). Covering this there would mean giving that CLI a new reflow case (a 320 px viewport and a 32 px default font, on `/catalog/eye/` and the artifact it checks) with a broken fixture as its negative case, and recording it in `test-seams.md` and `browser-verification.md`. That extends the CLI's contract beyond this fix, so it's left for the owner to decide.

**Sweep findings with other causes,** ticketed: [03](03-keep-the-end-of-the-page-inside-the-column-at-200-text.md) (the end of the page's revisit rows, 97 to 99 px at 200% text), [04](04-keep-the-public-signed-out-notice-inside-320-px-at-200-text.md) (the public signed-out notice, 14 px) and [05](05-keep-the-phone-bar-s-button-inside-the-screen-at-200-text.md) (the phone bar's button past the screen, no scroll).

**Evidence** is local and untracked, in `/home/isolino/.t3/worktrees/artifactory-oss/t3-fbeccba5-b4ef729ed263a301/.look/sideways-scroll/`: `report.md` first. The scripts are in `/tmp/ss/`.
