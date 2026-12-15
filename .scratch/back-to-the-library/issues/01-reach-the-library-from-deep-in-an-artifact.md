# 01: Reach the Library from deep in an artifact

Status: claimed
Blocked by: None (can start immediately)

Design-system work: run it in a local session with impeccable, after `PRODUCT.md` and `DESIGN.md`.

**Problem:** the only link back to the Library is in the running head. Deep in an artifact, the owner has to scroll all the way up, or jump to the first section and then scroll up a bit, to reach it.

**What to build:** a way back to the Library that is in reach from anywhere in the artifact, on phone and desktop.

- [ ] From any scroll position, the owner reaches the Library in one action, without scrolling.
- [x] A draft leads back to the drafts page instead, as the running head's link does.
- [x] A visitor's form gets no such link, as its running head has none.

## Comments

### 2026-12-14: variants to choose from

**Unresolved:** the owner picks one way back. It blocks this ticket's build only.

Three variants are prototyped on branch `t3/design-audit-library-prototypes` (`design-system/prototypes/BackVariants.astro`, included by one marked line in `ArtifactLayout.astro`) and compared on `.look/ui-audit/compare.html`, section 2, in the worktree `/home/isolino/.t3/worktrees/artifactory-oss/t3-048375f7-48cbcc80538e9557`. Open any artifact with `?__variant=bar`, `bar-pinned` or `head-pinned` to try one. Each was captured deep in the sample at 393 px and 1280 px, light and dark, on a draft and in a visitor's form: a draft's link reads "Drafts" ("Rascunhos") and leads to `/drafts/`, and a visitor's form shows none.

- **In the bar:** "← Library" first in the phone bar, and the rail's last line on a desktop. It needs a flick up to slide the bar in, so it misses "without scrolling", and at 393 px it truncates the bar's position.
- **In the bar, kept in view:** the same, with the bar staying in once the masthead is out of view. It meets the checklist where a bar exists, and covers about 68 px of the phone's height.
- **Running head, kept in view (recommended):** once the masthead scrolls away, a running head stays at the top with "← Library" and, on a phone, the current section. It meets every item on every artifact, the ones with no bar or rail included, and covers 48 px.

An artifact without contents or questions has no bar and no rail, so a bar variant needs the bar on every owner's page first. Whichever is chosen, the end of the page could end with the same link, since finishing an artifact is when the owner most often goes back.

### 2026-12-14: the owner's direction

**Approved:** none of the three variants. The owner rejected the bar variants because the bar covers the text, and the kept running head because it spends phone height, which is the scarcest thing on a phone. Their direction: put the way back **inside Contents**, so it takes no room until asked for.

So the way back is a "← Library" (draft: "← Drafts", "Rascunhos"; visitor's form: none) inside the Contents sheet on a phone, and in the rail's contents on a desktop. That changes the checklist's "one action, without scrolling": on a phone it becomes a flick up to bring the bar back, "Contents", then the link. The owner chose that trade over reserved screen space.

Open for the build, to show the owner in screenshots before merging:
- Where in the sheet it sits (in the sheet's header beside "Close" is the first thing to try), and where in the desktop rail.
- An artifact with fewer than three sections has no Contents (`sectionsForContents`), and one with no questions either has no bar at all. Those are short; the end of the page should carry the same link (the audit's item 5), and the build says whether that is enough or whether such a page needs Contents anyway.

**Unresolved:** the owner confirms the screenshots of the built way back. It blocks merging this ticket only.

### 2026-12-14: the way back built, waiting on the owner's screenshots

Built on branch `t3/library-desk-way-back` (worktree `t3-4cac6563-6fc6b8d9793e5442`, off local `main`), commits `de58a27` and `6d07601`, with the Library's Desk (`.scratch/library-front-page/issues/01-a-library-that-fits-thirty-artifacts.md`).

**Result:** the running head's back link is now `ArtifactBack.astro`, and `ArtifactFrame.astro` repeats it in three more places, each the same arrow and "Biblioteca" / "Library", or "Rascunhos" / "Drafts" to `/drafts/` on a draft:
- **Contents sheet (phone):** in the header, right of "Sumário" and before "Fechar", at Fechar's 1rem. Opening the sheet still focuses Fechar (`autofocus`), since the link is now the sheet's first focusable and Enter on it would leave the page.
- **Rail (desktop):** the line under the contents' last row, flush on the text edge as Recomeçar is, so it stays in view while the rows scroll.
- **End of the page (audit item 5):** the close's last line, under the attempts. An artifact without questions has no close, so it now ends with the close's 4px rule and the link alone. That covers the pages with no Contents and no bar; they are short, so this seems enough without giving them Contents.
A visitor's form shows none of the three (and keeps the running head's place empty, as before), and none prints. The catalog's "short" and "visitor" pages say so.

**Checklist:** the first item now reads as the owner's direction set it: on a phone, a flick up to bring the bar back, Sumário, then the link; on a desktop, the rail's link is always in view on a page with Contents; elsewhere, the end of the page. Left unticked until the owner confirms the screenshots.

**Validation:** seam 1 (`tests/check/library-and-question-manifest.test.ts`) checks every way back's place, target and labels for a published artifact with Contents, a draft with Contents, artifacts without Contents with and without questions, and a draft without Contents; they fail against the old frame and pass on the branch. A visitor's form hides the links by CSS, which happy-dom doesn't apply, so the screenshots show it. Screenshots, untracked, in `.look/library-desk/shots/` of that worktree (`back-*`).

**Unresolved:** the owner confirms the screenshots of the built way back. It blocks merging this ticket only.
