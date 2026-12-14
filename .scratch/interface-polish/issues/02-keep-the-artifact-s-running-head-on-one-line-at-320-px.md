# 02: Keep the artifact's running head on one line at 320 px

Status: claimed
Blocked by: None (can start immediately)

Design-system work: run it in a local session with impeccable, after `PRODUCT.md` and `DESIGN.md`.

**Problem:** at 320 px, the reflow floor, the artifact's running head breaks onto two lines: the size ("11 sections · 13 questions") wraps under the back link, so the running head loses the one height DESIGN.md gives it on every page and the eye is no longer centred between its neighbours. Evidence: `.look/ui-audit/audit/artifact-320-light.png` in the phase A worktree.

**What to build:** the running head keeps its one line at every width from 320 px up, in English and pt-BR, on the owner's form, a draft and a visitor's form, without losing what the size tells the owner.

- [ ] At 320 px the running head is one line, 2.125rem to the foot of its rule, on the sample in English and on a pt-BR artifact, its draft and its visitor's form.
- [ ] At 393 px and 1280 px, the running head is unchanged.
- [ ] Nothing the size says is lost to a screen reader or to print.
- [ ] Checked at zoom 200% and in dark.

## Comments

### 2026-12-14: approved

**Approved:** the owner asked, in the orchestrator thread on 2026-12-14, for a better interface that keeps its direction ([spec](../../stable-fast-better/spec.md), workstream 2). This item is audit item 2 of the [spec's "interface, phase A" comment](../../stable-fast-better/spec.md#2026-12-14-interface-phase-a-audit-and-prototypes), one of the items that need no choice from the owner, so the orchestrator approved it for phase B. Scope: this ticket's checklist only.
