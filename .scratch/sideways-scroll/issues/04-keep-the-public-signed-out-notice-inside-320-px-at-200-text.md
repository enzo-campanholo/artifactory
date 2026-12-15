# 04: Keep the public signed-out notice inside 320 px at 200% text

Status: resolved
Blocked by: None (can start immediately)

Design-system work: run it in a local session with impeccable, after `PRODUCT.md` and `DESIGN.md`.

**Problem:** with the browser's text size at 200%, `/catalog/public-signed-out/` scrolls 14 px sideways at 320 px and 340 px. DESIGN.md allows no sideways page scroll from 320 px to 1920 px. The notice's " · " after "Sign in from the Library" stands past the right edge. The sweep for [01](01-keep-the-eye-catalog-page-inside-320-px.md) and [02](02-keep-the-sample-s-stage-inside-the-column-at-200-text.md) found it, on `473f41d` and on their fix alike. Evidence: `.look/sideways-scroll/evidence/others/notice-public-signed-out-320-200.png`.

**Cause:** `state-notices.css` keeps `.state-notice-joined` on one line (`white-space: nowrap`), so the action and the " · " that follows it stay together; at 32 px that run is 302 px wide (32 to 334 px), wider than the 320 px band. The action itself still wraps inside its box ("Sign in from the / Library"), so it is the separator kept beside the action's box that runs out, not the words. Unlike 01 and 02 this is no fixed minimum in a grid; it's the rule that keeps a separator on its neighbour's line.

**What to build:** the notice band holds inside the viewport at 200% text from 320 px up, with each " · " still never starting a line, and nothing changed at 100% text.

- [x] At 200% text, no sideways scroll on `/catalog/public-signed-out/` from 320 px to 1920 px, nor on any other notice's catalog page.
- [x] At 100% text, the notice band's screenshots are pixel-identical at 320, 393, 768, 1280 and 1920 px.

## Comments

### 2026-12-15: approved

**Approved** (the orchestrator's design call, delegated by the owner, in its brief to this session, thread `11d25e9d-4a87-4999-ba7d-33fecc521dca`, 2026-12-15, item 04): the notice wraps at the " · " when it can't hold the line, so the action drops to its own line instead of pushing the page wider. Nothing may change where it fits today. Scope: `.state-notice-joined` in `state-notices.css`, which every notice band shares (the artifact page's and the Library's), and DESIGN.md › State notices.

### 2026-12-15: resolved

**Result:** fixed in `3565b00`. `.state-notice-joined` was `white-space: nowrap`, so the action's box took the line's whole width and the " · " glued after it ran past the screen. It is now one inline flex run (`display: inline-flex; align-items: baseline; max-inline-size: 100%`). The action shrinks and wraps its label inside its box, which leaves the " · " room beside it, and no break can come between them. The notice still breaks at the space after the " · " before the action, so where the line can't hold the action, the action drops to its own line. Each " · " still never starts a line. DESIGN.md › State notices says so.

**Shared part:** `state-notices.css` draws every notice band, on the artifact page and the Library. The sweep covers every notice's catalog page: `load-failed`, `signed-out`, `public-signed-out`, `artifact-updated`, `attempt-switched`, `started-over`, `not-saved` and `saving`.

**Validation:** the evidence is untracked in `.look/sideways-scroll-2/`, under `report.md`.
- 200% text: before, 14 px sideways at 320 and 340 px, with the " · " at 320–334 px. After, 0: the action ends at 258 px and its " · " stands at 258–272 px (`evidence/04-notice-320-200-after.png`). The sweep holds from 320 to 1920 px on every page.
- 100% text: `public-signed-out` and `signed-out` are pixel-identical at 320, 393, 768, 1280 and 1920 px. Every other notice page is identical, or differs only by the noise explained in `pixdiff-classified.json`.
- `scripts/heavy pnpm check` runs on the commit that carries this comment.

**Decisions:** [approved](#2026-12-15-approved).
