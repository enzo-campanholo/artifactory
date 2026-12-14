# 04: Give a step's caption the caption leading on a phone

Status: claimed
Blocked by: None (can start immediately)

Design-system work: run it in a local session with impeccable, after `PRODUCT.md` and `DESIGN.md`.

**Problem:** below 64rem, `page.css`'s `.step-where` sets `line-height: 1.25` on the whole step row, so a step's caption, set in the book face, wraps at 1.25 when it runs to two lines or more. Text that wraps wants at least 1.4. The shared part reaches the `Stepper` and the `Stage`. Evidence: `.look/ui-audit/audit/artifact-stepper-393-light.png` in the phase A worktree.

**What to build:** on a phone, a step's caption wraps at the caption leading (`--line-height-caption`, 1.4), while the counter keeps its tight line over it.

- [ ] On a phone, a Stepper's and a Stage's step caption wraps at 1.4.
- [ ] The counter, and the row on a desktop, are unchanged.
- [ ] `page.css` is a shared part: the Stepper's and the Stage's catalog pages are both checked at 393 px and 1280 px, light and dark, in English and pt-BR.

## Comments

### 2026-12-14: approved

**Approved:** the owner asked, in the orchestrator thread on 2026-12-14, for a better interface that keeps its direction ([spec](../../stable-fast-better/spec.md), workstream 2). This item is audit item 4 of the [spec's "interface, phase A" comment](../../stable-fast-better/spec.md#2026-12-14-interface-phase-a-audit-and-prototypes), one of the items that need no choice from the owner, so the orchestrator approved it for phase B. Scope: this ticket's checklist only.
