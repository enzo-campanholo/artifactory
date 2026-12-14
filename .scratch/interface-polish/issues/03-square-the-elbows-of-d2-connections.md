# 03: Square the elbows of D2 connections

Status: claimed
Blocked by: None (can start immediately)

Design-system work: run it in a local session with impeccable, after `PRODUCT.md` and `DESIGN.md`.

**Problem:** D2 writes a connection's bends as `S` curves with a radius of about 10 units (`L 184 286 S 184 296 194 296` in the sample), so every D2 diagram and diagram stepper draws round elbows, against the Square Corner Rule. `d2-board.ts` squares shape outlines only. Evidence: `.look/ui-audit/audit/artifact-d2-elbow-1280-light.png` in the phase A worktree.

**What to build:** every bend in a D2 connection is a square corner, in every `Diagram` and diagram `Stepper`, with the connection's ends, arrowheads, labels and dashes where they are.

- [ ] No connection in the sample's or the catalog's D2 boards draws a curve at a bend.
- [ ] A connection D2 draws as a curve on purpose, such as a self-loop, keeps its curve.
- [ ] `d2-board.ts` is a shared part: `Diagram` and the diagram `Stepper` are both checked on their catalog pages, light, dark and print, at 393 px and 1280 px.
- [ ] DESIGN.md › D2 says connections bend square.

## Comments

### 2026-12-14: approved

**Approved:** the owner asked, in the orchestrator thread on 2026-12-14, for a better interface that keeps its direction ([spec](../../stable-fast-better/spec.md), workstream 2). This item is audit item 3 of the [spec's "interface, phase A" comment](../../stable-fast-better/spec.md#2026-12-14-interface-phase-a-audit-and-prototypes), one of the items that need no choice from the owner, so the orchestrator approved it for phase B. Scope: this ticket's checklist only.
