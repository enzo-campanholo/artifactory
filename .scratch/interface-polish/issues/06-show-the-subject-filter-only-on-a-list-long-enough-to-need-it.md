# 06: Show the subject filter only on a list long enough to need it

Status: claimed
Blocked by: None (can start immediately)

Design-system work: run it in a local session with impeccable, after `PRODUCT.md` and `DESIGN.md`.

**Problem:** the subject filter shows whenever a list holds more than one subject, so a drafts page with three rows gets a filter and a count as wide as the list. On a list that short the owner sees every row at once and the filter only pushes them down. Evidence: `.look/ui-audit/audit/drafts-393-light.png` in the phase A worktree.

**What to build:** the Library and the drafts page show the filter only when their list is long enough to need it, at a threshold this ticket decides and records.

- [ ] The threshold is decided from what fits on the target phone's first screen, and recorded in a comment here and in DESIGN.md.
- [ ] Below it, the page shows no filter and no count, and the rows start where the filter stood; at and above it, the page is unchanged.
- [ ] A `?subject=` link on a page without the filter shows every row, as an unknown subject does today.
- [ ] Seam 1 covers both sides of the threshold.
- [ ] Checked at 320 px, 393 px and 1280 px, light and dark.

## Comments

### 2026-12-14: approved

**Approved:** the owner asked, in the orchestrator thread on 2026-12-14, for a better interface that keeps its direction ([spec](../../stable-fast-better/spec.md), workstream 2). This item is audit item 8 of the [spec's "interface, phase A" comment](../../stable-fast-better/spec.md#2026-12-14-interface-phase-a-audit-and-prototypes), one of the items that need no choice from the owner, so the orchestrator approved it for phase B. Scope: this ticket's checklist only.
