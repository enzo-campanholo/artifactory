# 09: Hold captions and opened notes to a measure

Status: claimed
Blocked by: None (can start immediately)

Design-system work: run it in a local session with impeccable, after `PRODUCT.md` and `DESIGN.md`.

**Problem:** [ticket 07](07-hold-prose-to-a-textbook-measure.md) held prose to a textbook measure, and left two smaller styles as they were: a figure's one-line caption in condensed Archivo runs to about 88 characters, and a note opened under its paragraph (below 80rem) to about 86. Both are set at 0.85em across the column. Ticket 07's "Left as they are" gives the case for leaving them, and says a later ticket can cap them if the owner wants. The owner does.

**What to build:** a measure for figure captions and for notes opened under their paragraph, so neither runs much past a textbook's line, with everything else as it is.

- [ ] Line lengths measured before and after, longest and typical, for captions (one-line and wrapped) and opened notes, in Portuguese and English, on the sample and the catalog at 1024, 1280, 1440 and 1920 px.
- [ ] The measure chosen with impeccable, with its reason. It may be the prose measure or one of its own. How a capped caption sits under a wider figure, centred or set to the left edge, is decided by DESIGN.md's figure rules.
- [ ] Only captions and opened notes change: prose, figures, Stages, D2 diagrams, tables, code, the margin's notes at 80rem and up, the rail, the running head and the phone layout stay pixel-identical, and nothing changes at 393 px or 320 px unless a caption or note there ran past the new measure.
- [ ] DESIGN.md (and `.impeccable/design.json`) state the rule and its reason.
- [ ] Before and after shots of the sample and the catalog at 1024, 1280, 1440 and 1920 px, light and dark, and at 320 and 393 px, with every changed region in the pixel diff explained.
- [ ] No sideways scroll from 320 to 1920 px, at 100% and 200% text; print no worse.
- [ ] The owner confirms the shots before merge.

## Comments

### 2026-12-16: approved

**Approved:** the owner agreed, in the orchestrator thread (`11d25e9d-4a87-4999-ba7d-33fecc521dca`) on 2026-12-16, to ticket 07's follow-up: cap figure captions and notes opened under their paragraph. The owner confirmed that this work may change files outside `artifacts/`. Scope: the caption and opened-note rules in the design system and `src/`, DESIGN.md and `.impeccable/design.json`. The owner confirms the shots before merge.

**Unresolved (the owner):** confirm the before and after shots. It blocks merging this ticket only.

### 2026-12-16: claimed

**Claimed** by the design sub-agent on branch `t3/caption-note-measure`, under the approval above. Scope: the caption and opened-note rules only.
