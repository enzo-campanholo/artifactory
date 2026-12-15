# 03: Keep the end of the page inside the column at 200% text

Status: resolved
Blocked by: None (can start immediately)

Design-system work: run it in a local session with impeccable, after `PRODUCT.md` and `DESIGN.md`.

**Problem:** with the browser's text size at 200% (a 32 px default font), an artifact page whose end of the page lists questions to revisit scrolls sideways from 320 px to 400 px: 97 px at 320 px on `/catalog/answered-elsewhere/`, `/catalog/attempt-switched/` and `/catalog/many-questions/`, 99 px on `/catalog/saved-wrong/`, falling by 20 px for each 20 px wider. DESIGN.md allows no sideways page scroll from 320 px to 1920 px. The sweep for [01](01-keep-the-eye-catalog-page-inside-320-px.md) and [02](02-keep-the-sample-s-stage-inside-the-column-at-200-text.md) found it, on `473f41d` and on their fix alike.

**Cause:** `page.css` sets each revisit row (`.revisit-list > li`) on `grid-template-columns: 8.75rem 1fr`. At 32 px that number column is 280 px, wider than the 240 px column at 320 px before its gap, inset and section are added, so a row is at least 377 px. `.page-close` is a grid, so its track grows to that row and carries Recomeçar's line and the attempts heading ("Your attempts") past the column with it. A probe that lets the number column shrink (`minmax(0, 8.75rem)`) removes the scroll on both pages but leaves the section column 0 px wide, so the fix needs a layout choice, not just a constraint: `.look/sideways-scroll/revisit-probe.txt`.

**Shared part:** `page.css` draws these rows for the artifact page and for the Library's and the drafts page's To revisit, so a fix reaches both and checks both.

**What to build:** where a revisit row can't hold its number and section side by side, the section drops under the number, as a Library line drops its status under its title, with nothing past the column and the look unchanged at 100% text.

- [x] At 200% text, no sideways scroll on the four pages above from 320 px to 1920 px, and the Library's To revisit holds too, with seeded wrong answers.
- [x] At 100% text, before and after screenshots of the sample, the Library and the catalog pages are pixel-identical at 320, 393, 768, 1280 and 1920 px.
- [x] DESIGN.md › The end of the page says where the section drops.

## Comments

### 2026-12-15: approved

**Approved** (the orchestrator's design call, delegated by the owner, in its brief to this session, thread `11d25e9d-4a87-4999-ba7d-33fecc521dca`, 2026-12-15, item "03, the To revisit rows"): where a row is too narrow for the fixed 8.75rem number column beside the section, the section stacks under the question link, so neither shrinks to nothing, through a container query on the row as `page.css` does for the step row (`container: step-row / inline-size`, `@container step-row (width < 15rem)`). Nothing may change at 100% text from 320 px up. Scope: `.revisit-list > li` in `page.css`, which draws the artifact page's, the Library's and the drafts page's To revisit, and DESIGN.md › The end of the page.

### 2026-12-15: resolved

**Result:** fixed in `3565b00`. Each revisit row (`.revisit-list > li`, `page.css`) is an inline-size container (`revisit-row`), so its number no longer widens `.page-close`'s track. It lays out as a wrapping flex row: the link a fixed 8.75rem, the section the rest. Below `@container revisit-row (width < 15rem)` the link takes the row's whole line and the section sits under it, so neither shrinks to nothing. At 100% text the narrowest row from 320 px up is 16.25rem, so nothing changes there. DESIGN.md › The end of the page says where the section drops.

**Shared part:** `page.css` draws these rows on the artifact page, the Library and the drafts page. Checked on the four catalog pages and the sample, and on the Library with its To revisit seeded with the markup `library-revisit.ts` writes, since upstream's throwaway state has no wrong answers. Upstream's drafts page has no drafts, so it has no To revisit to check.

**Validation:** the evidence is untracked in `.look/sideways-scroll-2/`, under `report.md`.
- 200% text: before, 99/97 px sideways at 320 px and 19/17 px at 400 px, and 79 px on the seeded Library. After, the sweep (320–1920 px every 20 px, 25 pages, 100% and 200%) holds everywhere, the seeded Library included.
- 100% text: pixel-identical at 320, 393, 768, 1280 and 1920 px for `saved-wrong`, `many-questions` and the seeded Library. On `answered-elsewhere` and `attempt-switched` the only differences are the attempts clock and the matching rows' timing, which differ the same way between two captures of the before build (`pixdiff-classified.json`).
- `scripts/heavy pnpm check` runs on the commit that carries this comment.

**Decisions:** [approved](#2026-12-15-approved). **Left:** `.impeccable/design.json`'s To revisit sample still draws the rows as a grid; it renders the same at 100%.
