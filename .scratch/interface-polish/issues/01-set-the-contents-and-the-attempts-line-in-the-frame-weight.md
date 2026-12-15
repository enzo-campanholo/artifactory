# 01: Set the contents and the attempts line in the frame's weight

Status: resolved
Blocked by: None (can start immediately)

Design-system work: run it in a local session with impeccable, after `PRODUCT.md` and `DESIGN.md`.

**Problem:** on a phone, the folded contents and the contents sheet set their section titles in Archivo at 400: `.artifact-sections` (`ArtifactFrame.astro`) sets no weight, and only the rail around it sets 500 on a desktop. The attempts panel's "No attempts yet." (`.attempts-none`, `AttemptsPanel.astro`) is Archivo at 400 at every width. DESIGN.md's Frame and Copy Rule says Archivo is never set at 400. Evidence: `.look/ui-audit/audit/artifact-fold-open-393-light.png` in the phase A worktree.

**What to build:** every piece of text Archivo sets on the artifact page, the Library and the drafts page is at 500 or heavier, with each part at the weight DESIGN.md gives its role.

- [x] The folded contents and the contents sheet set section titles at 500 and their numbers at 600, as the rail does, with the current row at 700.
- [x] "No attempts yet." / "Nenhuma tentativa ainda." is set at 500.
- [x] A sweep of the artifact page (phone and desktop, sheet open), the Library, the drafts page and the catalog finds no text in Archivo at 400.
- [x] The rail on a desktop is unchanged.
- [x] Checked at 393 px and 1280 px, light and dark, in English and pt-BR.

## Comments

### 2026-12-14: approved

**Approved:** the owner asked, in the orchestrator thread on 2026-12-14, for a better interface that keeps its direction ([spec](../../stable-fast-better/spec.md), workstream 2). This item is audit item 1 of the [spec's "interface, phase A" comment](../../stable-fast-better/spec.md#2026-12-14-interface-phase-a-audit-and-prototypes), one of the items that need no choice from the owner, so the orchestrator approved it for phase B. Scope: this ticket's checklist only.

### 2026-12-14: resolved

**Result:** `.artifact-sections` (the folded contents, the contents sheet and the rail), `.attempts-none` and `.attempts-list` set `--font-weight-frame` (500); the numbers keep 600 and the current row and the shown attempt 700, from their own rules. The sweep also found the attempts panel's rows at 400 ("esta tentativa", dates), and reading the source found `.library-empty` (the empty Library's line) at 400; both are fixed here, as the ticket's third item asks.

**Commits:** `0b3c5e5`.

**Validation:** `tools/probe.mjs weights` walks every visible text in Archivo on the sample, a pt-BR artifact, its draft, the Library, the drafts page and nine catalog pages, at 393 px (folded contents and sheet open) and 1280 px: 82 hits at 400 before (`probe-weights-before.json`), none after (`probe-weights-after.json`). The rail is pixel-identical at 1280 (`sample-top-1280-*`).

**Before and after:** `pairs/sample-fold-open-393-light-0-250.png`, `pairs/sample-end-393-light-0-end.png`; `before|after/{sample,pt}-fold-open-393-{light,dark}.png`, `sample-sheet-393-{light,dark}.png`, `pt-end-393-light.png`.

**Evidence** is local and untracked, in `/home/isolino/.t3/worktrees/artifactory-oss/t3-e12d844b-91aa7fb4fff50175/.look/ui-polish/`: `before/` and `after/` hold the same shots of a build of the commit before this work (`11a8a93`, kept as `dist-before/`) and of this branch, `pairs/` before-and-after crops, and `probe-*.json` the measurements. The build included 21 throwaway pt-BR placeholder artifacts (19 Library rows, 3 drafts, a public 12-section, 13-question artifact and its draft twin), written by `tools/placeholders.mjs` and deleted before the check; none was committed. `tools/diff.mjs` compared every pair pixel by pixel, and every changed band was traced to one of this round's tickets.
