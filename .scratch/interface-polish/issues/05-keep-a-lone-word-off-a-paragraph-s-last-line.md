# 05: Keep a lone word off a paragraph's last line

Status: claimed
Blocked by: None (can start immediately)

Design-system work: run it in a local session with impeccable, after `PRODUCT.md` and `DESIGN.md`.

**Problem:** prose leaves single words on last lines ("bank.", "message?") at 393 px and 1280 px, since no paragraph sets `text-wrap: pretty`. Evidence: `.look/ui-audit/audit/artifact-393-light.png` in the phase A worktree.

**What to build:** an artifact's paragraphs and list items wrap with `text-wrap: pretty`, so the browser keeps a lone word off the last line where it can.

- [ ] Paragraphs and list items in an artifact's prose, statements, proofs, notes and questions set `text-wrap: pretty`.
- [ ] Headings keep `balance`; code, tables and the frame keep how they wrap.
- [ ] The sample at 393 px and 1280 px, light and dark and print, shows fewer one-word last lines and nothing worse, such as a paragraph that grew by a line for no gain.
- [ ] DESIGN.md › Typography says how prose wraps.

## Comments

### 2026-12-14: approved

**Approved:** the owner asked, in the orchestrator thread on 2026-12-14, for a better interface that keeps its direction ([spec](../../stable-fast-better/spec.md), workstream 2). This item is audit item 6 of the [spec's "interface, phase A" comment](../../stable-fast-better/spec.md#2026-12-14-interface-phase-a-audit-and-prototypes), one of the items that need no choice from the owner, so the orchestrator approved it for phase B. Scope: this ticket's checklist only.
