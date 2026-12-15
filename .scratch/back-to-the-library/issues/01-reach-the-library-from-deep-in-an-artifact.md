# 01: Reach the Library from deep in an artifact

Status: ready-for-agent
Blocked by: None (can start immediately)

Design-system work: run it in a local session with impeccable, after `PRODUCT.md` and `DESIGN.md`.

**Problem:** the only link back to the Library is in the running head. Deep in an artifact, the owner has to scroll all the way up, or jump to the first section and then scroll up a bit, to reach it.

**What to build:** a way back to the Library that is in reach from anywhere in the artifact, on phone and desktop.

- [ ] From any scroll position, the owner reaches the Library in one action, without scrolling.
- [ ] A draft leads back to the drafts page instead, as the running head's link does.
- [ ] A visitor's form gets no such link, as its running head has none.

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
