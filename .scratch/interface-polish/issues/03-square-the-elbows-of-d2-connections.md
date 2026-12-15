# 03: Square the elbows of D2 connections

Status: resolved
Blocked by: None (can start immediately)

Design-system work: run it in a local session with impeccable, after `PRODUCT.md` and `DESIGN.md`.

**Problem:** D2 writes a connection's bends as `S` curves with a radius of about 10 units (`L 184 286 S 184 296 194 296` in the sample), so every D2 diagram and diagram stepper draws round elbows, against the Square Corner Rule. `d2-board.ts` squares shape outlines only. Evidence: `.look/ui-audit/audit/artifact-d2-elbow-1280-light.png` in the phase A worktree.

**What to build:** every bend in a D2 connection is a square corner, in every `Diagram` and diagram `Stepper`, with the connection's ends, arrowheads, labels and dashes where they are.

- [x] No connection in the sample's or the catalog's D2 boards draws a curve at a bend.
- [x] A connection D2 draws as a curve on purpose, such as a self-loop, keeps its curve.
- [x] `d2-board.ts` is a shared part: `Diagram` and the diagram `Stepper` are both checked on their catalog pages, light, dark and print, at 393 px and 1280 px.
- [x] DESIGN.md › D2 says connections bend square.

## Comments

### 2026-12-14: approved

**Approved:** the owner asked, in the orchestrator thread on 2026-12-14, for a better interface that keeps its direction ([spec](../../stable-fast-better/spec.md), workstream 2). This item is audit item 3 of the [spec's "interface, phase A" comment](../../stable-fast-better/spec.md#2026-12-14-interface-phase-a-audit-and-prototypes), one of the items that need no choice from the owner, so the orchestrator approved it for phase B. Scope: this ticket's checklist only.

### 2026-12-14: resolved

**Result:** `d2-board.ts` rewrites each `S` bend of a `.connection` path as two lines through its control point, which is the corner, and sets connections' joins to miter and their caps to square (D2 had joined and capped them round). Arrowheads, labels and dashes are untouched. A connection D2 draws as a curve (`C`, as dagre draws every connection) keeps it. The third item's wording was wrong about self-loops: ELK draws a self-loop with `S` bends too, so it squares like any other bend; the item's intent, that a curve drawn as a curve stays one, holds.

**Shared part:** `d2-board.ts` reaches `Diagram` and the diagram `Stepper`; both were checked on the sample and on the catalog's components page, light, dark and print, at 393 px and 1280 px.

**Commits:** `87c6731`.

**Tests:** seam 1's "draws diagram boxes and the bends of their connections with square corners" (extended from the boxes-only test): the fixture's `organelas.d2` gains a second connection, which ELK bends, and the test asserts a bent connection exists and that no connection has an `S`. D2 writes that bend with `S`, so without the redraw the test fails.

**Before and after:** `pairs/d2-sample-stepper-718-light-print-0-end.png`, `pairs/d2-sample-diagram-1280-light-0-end.png`, `pairs/d2-catalog-stepper-1280-dark-0-end.png`; all 16 `d2-*` shots in `before/` and `after/`.

**Evidence** is local and untracked, in `/home/isolino/.t3/worktrees/artifactory-oss/t3-e12d844b-91aa7fb4fff50175/.look/ui-polish/`: `before/` and `after/` hold the same shots of a build of the commit before this work (`11a8a93`, kept as `dist-before/`) and of this branch, `pairs/` before-and-after crops, and `probe-*.json` the measurements. The build included 21 throwaway pt-BR placeholder artifacts (19 Library rows, 3 drafts, a public 12-section, 13-question artifact and its draft twin), written by `tools/placeholders.mjs` and deleted before the check; none was committed. `tools/diff.mjs` compared every pair pixel by pixel, and every changed band was traced to one of this round's tickets.
