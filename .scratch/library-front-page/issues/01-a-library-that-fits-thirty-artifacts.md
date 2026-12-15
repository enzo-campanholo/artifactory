# 01: A Library that fits thirty artifacts

Status: ready-for-agent
Blocked by: None (can start immediately)

Design-system work: run it in a local session with impeccable, after `PRODUCT.md` and `DESIGN.md`.

**Problem:** the Library lists every artifact as a two-line row, in one column, newest first. At about thirty artifacts, a phone shows the heading, the filter and seven rows on its first screen, and the list runs to about 4,000 px at 393 px. "To revisit" comes after all of it, 3,600 px down on a phone and 3,100 px down at 1280 px, so what the owner most needs to study again is the last thing on the page. The owner asked, in the orchestrator thread on 2026-12-14, for a Library that doesn't list every artifact as a wall and puts "To revisit" higher, not grouped by subject, chosen from prototypes (`.scratch/stable-fast-better/spec.md`, "Approved (Library)").

**What to build:** the variant the owner picks, built properly in `LibraryLayout.astro` for both the Library and the drafts page. Then delete the prototype harness (`src/prototypes/README.md` lists every file).

- [ ] "To revisit" is on the first screen at 393 × 852 and at 1280 × 900 whenever there is something to revisit, with 31 artifacts listed.
- [ ] Every artifact stays reachable from the Library, and none is grouped by subject.
- [ ] The statuses and "To revisit" still paint with the rows from what this device last loaded, and the load corrects them without moving the rows, as DESIGN.md requires.
- [ ] Every state the prototype shows still holds: empty, one artifact, about thirty, much and nothing to revisit, no attempts, first visit while loading, load failed, signed out, Library updated.
- [ ] Phone and desktop, light, dark and print; no sideways scroll from 320 px to 1920 px.
- [ ] DESIGN.md's Navigation › Library and drafts page, and its Layout › Library, describe the new page, and `GLOSSARY.md` names any new concept.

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
