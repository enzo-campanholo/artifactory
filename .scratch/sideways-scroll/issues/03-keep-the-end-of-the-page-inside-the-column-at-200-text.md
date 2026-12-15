# 03: Keep the end of the page inside the column at 200% text

Status: claimed
Blocked by: None (can start immediately)

Design-system work: run it in a local session with impeccable, after `PRODUCT.md` and `DESIGN.md`.

**Problem:** with the browser's text size at 200% (a 32 px default font), an artifact page whose end of the page lists questions to revisit scrolls sideways from 320 px to 400 px: 97 px at 320 px on `/catalog/answered-elsewhere/`, `/catalog/attempt-switched/` and `/catalog/many-questions/`, 99 px on `/catalog/saved-wrong/`, falling by 20 px for each 20 px wider. DESIGN.md allows no sideways page scroll from 320 px to 1920 px. The sweep for [01](01-keep-the-eye-catalog-page-inside-320-px.md) and [02](02-keep-the-sample-s-stage-inside-the-column-at-200-text.md) found it, on `473f41d` and on their fix alike.

**Cause:** `page.css` sets each revisit row (`.revisit-list > li`) on `grid-template-columns: 8.75rem 1fr`. At 32 px that number column is 280 px, wider than the 240 px column at 320 px before its gap, inset and section are added, so a row is at least 377 px. `.page-close` is a grid, so its track grows to that row and carries Recomeçar's line and the attempts heading ("Your attempts") past the column with it. A probe that lets the number column shrink (`minmax(0, 8.75rem)`) removes the scroll on both pages but leaves the section column 0 px wide, so the fix needs a layout choice, not just a constraint: `.look/sideways-scroll/revisit-probe.txt`.

**Shared part:** `page.css` draws these rows for the artifact page and for the Library's and the drafts page's To revisit, so a fix reaches both and checks both.

**What to build:** where a revisit row can't hold its number and section side by side, the section drops under the number, as a Library line drops its status under its title, with nothing past the column and the look unchanged at 100% text.

- [ ] At 200% text, no sideways scroll on the four pages above from 320 px to 1920 px, and the Library's To revisit holds too, with seeded wrong answers.
- [ ] At 100% text, before and after screenshots of the sample, the Library and the catalog pages are pixel-identical at 320, 393, 768, 1280 and 1920 px.
- [ ] DESIGN.md › The end of the page says where the section drops.

## Comments

### 2026-12-15: approved

**Approved** (the orchestrator's design call, delegated by the owner, in its brief to this session, thread `11d25e9d-4a87-4999-ba7d-33fecc521dca`, 2026-12-15, item "03, the To revisit rows"): where a row is too narrow for the fixed 8.75rem number column beside the section, the section stacks under the question link, so neither shrinks to nothing, through a container query on the row as `page.css` does for the step row (`container: step-row / inline-size`, `@container step-row (width < 15rem)`). Nothing may change at 100% text from 320 px up. Scope: `.revisit-list > li` in `page.css`, which draws the artifact page's, the Library's and the drafts page's To revisit, and DESIGN.md › The end of the page.
