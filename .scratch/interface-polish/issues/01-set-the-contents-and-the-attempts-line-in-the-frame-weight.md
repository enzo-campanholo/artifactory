# 01: Set the contents and the attempts line in the frame's weight

Status: claimed
Blocked by: None (can start immediately)

Design-system work: run it in a local session with impeccable, after `PRODUCT.md` and `DESIGN.md`.

**Problem:** on a phone, the folded contents and the contents sheet set their section titles in Archivo at 400: `.artifact-sections` (`ArtifactFrame.astro`) sets no weight, and only the rail around it sets 500 on a desktop. The attempts panel's "No attempts yet." (`.attempts-none`, `AttemptsPanel.astro`) is Archivo at 400 at every width. DESIGN.md's Frame and Copy Rule says Archivo is never set at 400. Evidence: `.look/ui-audit/audit/artifact-fold-open-393-light.png` in the phase A worktree.

**What to build:** every piece of text Archivo sets on the artifact page, the Library and the drafts page is at 500 or heavier, with each part at the weight DESIGN.md gives its role.

- [ ] The folded contents and the contents sheet set section titles at 500 and their numbers at 600, as the rail does, with the current row at 700.
- [ ] "No attempts yet." / "Nenhuma tentativa ainda." is set at 500.
- [ ] A sweep of the artifact page (phone and desktop, sheet open), the Library, the drafts page and the catalog finds no text in Archivo at 400.
- [ ] The rail on a desktop is unchanged.
- [ ] Checked at 393 px and 1280 px, light and dark, in English and pt-BR.

## Comments

### 2026-12-14: approved

**Approved:** the owner asked, in the orchestrator thread on 2026-12-14, for a better interface that keeps its direction ([spec](../../stable-fast-better/spec.md), workstream 2). This item is audit item 1 of the [spec's "interface, phase A" comment](../../stable-fast-better/spec.md#2026-12-14-interface-phase-a-audit-and-prototypes), one of the items that need no choice from the owner, so the orchestrator approved it for phase B. Scope: this ticket's checklist only.
