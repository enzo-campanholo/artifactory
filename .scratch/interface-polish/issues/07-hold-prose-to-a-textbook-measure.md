# 07: Hold prose to a textbook measure

Status: claimed
Blocked by: None (can start immediately)

Design-system work: run it in a local session with impeccable, after `PRODUCT.md` and `DESIGN.md`.

**Problem:** at 1280 px some lines of an artifact's prose run to about 89 characters, past the 60–75 a reading measure allows. Evidence: the phase A audit, item 9.

**What to build:** measure the artifact's lines and decide whether the measure stands. If it doesn't, change only the measure, so prose reads at a textbook's line length while everything else in the world stays as it is.

- [ ] Line lengths measured, longest and typical, for prose, lists, step captions, question text and notes, in Portuguese and English, on the sample and the catalog at 1024, 1280, 1440 and 1920 px, with where the measure comes from.
- [ ] A decision, recorded here: keep the measure (wontfix, with the reasons) or change it.
- [ ] If changed: the type size, the leading, the margin's numbers, the rail, the running head and the phone layout stay as they are, and nothing changes at 393 px or 320 px.
- [ ] If changed: prose, figures, Stages, D2 diagrams, tables and code line up with each other and with the margin, and this ticket says whether wide blocks keep a wider column.
- [ ] If changed: DESIGN.md (and `.impeccable/design.json`) state the rule and its reason.
- [ ] Before and after shots of the sample and the catalog at 1024, 1280, 1440 and 1920 px, light and dark, and at 320 and 393 px (pixel-identical), with every changed region in the pixel diff explained.
- [ ] No sideways scroll from 320 to 1920 px, at 100% and 200% text; print no worse.

## Comments

### 2026-12-15: approved and claimed

**Approved:** the owner asked, in the orchestrator thread on 2026-12-14, for a better interface that keeps its direction ([spec](../../stable-fast-better/spec.md), workstream 2). This is audit item 9 of the [spec's "interface, phase A" comment](../../stable-fast-better/spec.md#2026-12-14-interface-phase-a-audit-and-prototypes), and the orchestrator delegated it with the measure left to this ticket's call (DESIGN.md owns it). The owner confirmed that this work may change files outside `artifacts/`. Scope: this ticket's checklist only.

**Claimed** by the design sub-agent on branch `t3/interface-prose-measure`.
