# 01: A Library that fits thirty artifacts

Status: resolved
Blocked by: None (can start immediately)

Design-system work: run it in a local session with impeccable, after `PRODUCT.md` and `DESIGN.md`.

**Problem:** the Library lists every artifact as a two-line row, in one column, newest first. At about thirty artifacts, a phone shows the heading, the filter and seven rows on its first screen, and the list runs to about 4,000 px at 393 px. "To revisit" comes after all of it, 3,600 px down on a phone and 3,100 px down at 1280 px, so what the owner most needs to study again is the last thing on the page. The owner asked, in the orchestrator thread on 2026-12-14, for a Library that doesn't list every artifact as a wall and puts "To revisit" higher, not grouped by subject, chosen from prototypes (`.scratch/stable-fast-better/spec.md`, "Approved (Library)").

**What to build:** the variant the owner picks, built properly in `LibraryLayout.astro` for both the Library and the drafts page. Then delete the prototype harness (`src/prototypes/README.md` lists every file).

- [x] "To revisit" follows In progress, as Desk prototyped it: with 31 artifacts listed, with the subject filter above it, it is on the first screen at 393 × 852 with up to three artifacts in progress and at 1280 × 900 with up to about six, and more in progress push it down (the owner accepted Desk's order on 2026-12-15).
- [x] Every artifact stays reachable from the Library, and none is grouped by subject.
- [x] The statuses, In progress and "To revisit" still paint with the rows from what this device last loaded, and a load that agrees leaves every node in place; a load that differs changes In progress and To revisit once and the list moves with them (accepted on 2026-12-15), and a link focused in In progress keeps focus.
- [x] Every state the prototype shows still holds: empty, one artifact, about thirty, much and nothing to revisit, no attempts, first visit while loading, load failed, signed out, Library updated.
- [x] Phone and desktop, light, dark and print; no sideways scroll from 320 px to 1920 px.
- [x] DESIGN.md's Navigation › Library and drafts page, and its Layout › Library, describe the new page, and `GLOSSARY.md` names any new concept.

## Comments

### 2026-12-14: prototypes ready, waiting on the owner's pick

**Unresolved:** the owner picks one Library variant. It blocks this ticket's build only; nothing else waits on it.

The comparison page is `.look/ui-audit/compare.html` in the worktree `/home/isolino/.t3/worktrees/artifactory-oss/t3-048375f7-48cbcc80538e9557` (branch `t3/design-audit-library-prototypes`). It is local and untracked; its header says how to rebuild the screenshots and run the prototypes live at `/prototypes/library/`, with every variant at 393 px and 1280 px, light and dark, and every state at 393 px.

- **As it is:** today's page, rendered by the prototype as the baseline.
- **Desk:** In progress, then To revisit, then every artifact as one compact line. Nothing is hidden; To revisit falls to about 700 px on a phone when four artifacts are in progress.
- **Contents (recommended):** To revisit first, then a numbered table of contents under month headings, each row's status at its right. To revisit is at 138 px and the whole page is about 3,000 px on a phone. It introduces artifact numbers, by publication order, which a deletion would shift.
- **Finder:** a find field, "Where you stopped" (in progress and to revisit, merged per artifact), the eight newest, then "Show all 31 artifacts". It is the shortest page, but it hides most of the Library behind a click.

The store's Library summaries carry no time of the latest attempt, so no variant can order by "studied most recently"; In progress and Where you stopped follow the list's published order. A variant that needs that order needs the summary to carry it first.

### 2026-12-14: the owner's pick

**Approved:** Desk. The owner, shown the four variants at 393 px, said "either as it is or desk. The other ones are too noisy", so Contents and Finder are out. Desk is built, as "as it is" leaves both reasons for this ticket in place: every artifact as a two-line wall, and To revisit 3,600 px down.

Keep Desk as quiet as the owner liked it: no artifact numbers, no month headings, no find field. Its checklist still holds; To revisit at about 700 px with four artifacts in progress is within the 852 px first screen, and the build checks it at the worst count the store allows on the first screen.

### 2026-12-14: Desk built, waiting on review

Built on branch `t3/library-desk-way-back` (worktree `t3-4cac6563-6fc6b8d9793e5442`, off local `main`), commits `de58a27` and `6d07601`, with `.scratch/back-to-the-library/issues/01-reach-the-library-from-deep-in-an-artifact.md`.

**Result:** `LibraryLayout.astro` draws Desk for the Library and the drafts page: "In progress" (two-line rows, as the old rows were), "To revisit" (the old groups, under a Label heading instead of the Close one), then every artifact as one line under "All artifacts" ("All drafts"), with its status ("Finished" or "N of M"), date and "Public". No numbers, month headings, find field or grouping by subject. The subject filter stays where it was needed before (more than one subject and seven rows or more) and narrows all three parts. `library-row-statuses-paint.js` now paints each line's status and In progress from this device's copy, and `library-row-statuses.ts` corrects both on the load, holding them to one literal as the revisit pair already did. The prototype harness was never on `main`, so there is nothing to delete here; its branch can go once this merges.

**Checklist:**
- First screen: with 31 artifacts and four in progress, "To revisit" starts at 733 px at 393 × 852 and at 599 px at 1280 × 900. Left unticked: each In progress row is about 115 to 145 px on a phone, so a fifth artifact in progress pushes it below 852 px there (and about an eighth at 1280). See the open question below.
- The statuses, In progress and To revisit paint from this device's copy before the first paint, and a load that agrees leaves every node in place (seam 3). A load that differs changes In progress or To revisit once, and the list under them moves with them: Desk puts both above the list, so this follows from the pick. DESIGN.md now says so.
- States captured at 393 px: empty (drafts), one artifact, 31, much and nothing to revisit, no attempts, first visit while loading and once loaded, load failed, signed out, Library updated, kept copy corrected, filtered. No sideways scroll at 320, 393, 1280 or 1920 px, nor at 320 px with 200% text. Print hides In progress and To revisit, so the list prints alone with its statuses.

**Validation:** seam 3 (`tests/store/library-statuses.test.ts`, `library-revisit.test.ts`) and seam 1 (`tests/check/library-and-question-manifest.test.ts`) rewritten for the new markup; 35 of the new cases fail against the old source and all pass on the branch. Screenshots, untracked, in `.look/library-desk/shots/` of that worktree.

**Unresolved:** the owner decides whether To revisit must stay on a phone's first screen with five or more artifacts in progress (a cap on In progress, or To revisit first), or whether Desk's order stands as prototyped. It blocks only ticking the first checklist item.

### 2026-12-15: the owner's answers

**Approved:** Desk's order stands, In progress then To revisit, as prototyped. The owner, shown the screenshots, accepted that five or more artifacts in progress push To revisit below a phone's first screen. The orchestrator decided the rest: the subject filter moves above In progress, so nothing it narrows stands above it; In progress rows say "N of M answered" alone, since their heading already says In progress; and a load that differs from this device's copy may move the list once, as DESIGN.md says.

### 2026-12-15: the follow-up built

On `t3/library-desk-way-back`, with the back-to-the-library follow-up.

**Result:**
- **Filter:** it now stands right under the Display heading, `--space-5` above the first part, and narrows all three parts as before.
- **Status wording:** In progress rows say "N of M answered".
- **Focus:** a review found that a load correcting any In progress row redrew the whole part, so an In progress link focused while the load was pending lost focus. `library-row-statuses.ts` now corrects In progress row by row by artifact ID: a row that stays keeps its node and every part the load leaves alone, rows that go are removed and rows that come are inserted in the list's order.
- **Docs:** DESIGN.md (Library and drafts page, Painting) and `test-seams.md` say so.

**Checklist:** the first and third items now read as the owner and the orchestrator decided, and both are ticked. With the filter above In progress, the first screen holds less than it did on 2026-12-14. With 31 artifacts and four in progress, To revisit's heading starts at 849 px at 393 × 852 (it was 733), right at the screen's foot, so a phone's first screen shows it with up to three in progress. At 1280 × 900 it starts at 683 px (it was 599).

**Validation:**
- **Focus test (seam 3):** a new case in `tests/store/library-statuses.test.ts` focuses a painted In progress link, then lets a load that differs arrive, four ways: another row's status changes, another row leaves, another row joins, and the focused row's own status changes. It failed in all four against the redraw (`expected false to be true`: the focused link was no longer in the document) and passes now.
- **Other tests:** seam 3 passes 51 of 51 cases in the two Library store files, and seam 1's Library file 34 of 34.
- **Screenshots:** untracked, as `r2-library-*` in `.look/library-desk/shots/`.

### 2026-12-15: closed

**Result:** Desk is merged into `main` (`3f6a13b`, `40a74b2`, `473f41d`) with the way back. Every checklist item is met as the owner and the orchestrator decided.

**Validation:**
- The full `pnpm check` passed with 0 failures on `473f41d` after the rebase, with the check's applicability `current`.
- A GPT 6.3 Astra review found two should-fixes: the sheet's header scrolling away, and focus lost when In progress was redrawn. Both were fixed in `473f41d`, with red-then-green tests.

**Unresolved:** with the filter above In progress, a phone's first screen (393 × 852, 31 artifacts, four in progress) shows only the edge of To revisit's heading, at 849 px (it was 733). The owner decides whether to:
- tighten the filter's gap to `1rem` (about 825 px);
- move the filter back below the parts; or
- leave it as is.

Nothing waits on the answer; a change would be a follow-up.
