# 05: Keep a lone word off a paragraph's last line

Status: resolved
Blocked by: None (can start immediately)

Design-system work: run it in a local session with impeccable, after `PRODUCT.md` and `DESIGN.md`.

**Problem:** prose leaves single words on last lines ("bank.", "message?") at 393 px and 1280 px, since no paragraph sets `text-wrap: pretty`. Evidence: `.look/ui-audit/audit/artifact-393-light.png` in the phase A worktree.

**What to build:** an artifact's paragraphs and list items wrap with `text-wrap: pretty`, so the browser keeps a lone word off the last line where it can.

- [x] Paragraphs and list items in an artifact's prose, statements, proofs, notes and questions set `text-wrap: pretty`.
- [x] Headings keep `balance`; code, tables and the frame keep how they wrap.
- [x] The sample at 393 px and 1280 px, light and dark and print, shows fewer one-word last lines and nothing worse, such as a paragraph that grew by a line for no gain.
- [x] DESIGN.md › Typography says how prose wraps.

## Comments

### 2026-12-14: approved

**Approved:** the owner asked, in the orchestrator thread on 2026-12-14, for a better interface that keeps its direction ([spec](../../stable-fast-better/spec.md), workstream 2). This item is audit item 6 of the [spec's "interface, phase A" comment](../../stable-fast-better/spec.md#2026-12-14-interface-phase-a-audit-and-prototypes), one of the items that need no choice from the owner, so the orchestrator approved it for phase B. Scope: this ticket's checklist only.

### 2026-12-14: resolved

**Result:** `.artifact-main :is(p, li):not(.page-close *)` sets `text-wrap: pretty`. It reaches prose, statements, proofs, notes, questions, step captions and the Stage's line; headings keep `balance`, buttons keep their own `balance`, the end of the page keeps its frame wrapping, and code (`white-space: pre`) and table cells are untouched. DESIGN.md › Typography says how prose wraps.

**Commits:** `a99f589`.

**Validation:** the pixel diff shows paragraph rewraps on the sample at 393 px and 1280 px, the pt-BR artifact and the catalog, in light, dark and print, and nothing else from this change; no paragraph read grew for nothing in the crops checked (the 393 px sample page grew 15 px in all, most of it ticket 04's caption leading). A one-word last line such as "fast." in the sample's notes now has company.

**Before and after:** `pairs/sample-full-1280-light-8000-8450.png`, `before|after/sample-full-{393,1280}-{light,dark}.png`, `pt-top-393-light.png`, `sample-print-718.png`.

**Evidence** is local and untracked, in `/home/isolino/.t3/worktrees/artifactory-oss/t3-e12d844b-91aa7fb4fff50175/.look/ui-polish/`: `before/` and `after/` hold the same shots of a build of the commit before this work (`11a8a93`, kept as `dist-before/`) and of this branch, `pairs/` before-and-after crops, and `probe-*.json` the measurements. The build included 21 throwaway pt-BR placeholder artifacts (19 Library rows, 3 drafts, a public 12-section, 13-question artifact and its draft twin), written by `tools/placeholders.mjs` and deleted before the check; none was committed. `tools/diff.mjs` compared every pair pixel by pixel, and every changed band was traced to one of this round's tickets.
