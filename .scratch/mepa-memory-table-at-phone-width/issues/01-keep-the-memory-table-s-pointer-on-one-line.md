# 01: Keep the MEPA memory table's pointer on one line

Status: resolved
Blocked by: None (can start immediately)

Design-system work: run it in a local session with impeccable, after `PRODUCT.md` and `DESIGN.md`.

**Problem:** at 393 px, a MEPA Stage's English memory table wraps the `← s` marker onto a second line. The table has five columns, and the `Offset` header is wider than pt-BR's `Desl.`, so the narrow `Top` column has no room left. pt-BR's `Topo` fits. The cause is the Stage's table layout, which every Stage shares, not MEPA itself. It was first seen while closing machine trace 06 (`9f466c2`) and again on 08, and was left for a design-system session.

**What to build:** keep each memory-table cell's marker on one line at phone width in both languages, without horizontal overflow.

- [x] On `/catalog/mepa/` at 393 px, in English and pt-BR, `← s` stays on one line in every step, including a call's record with negative offsets.
- [x] Every Stage on `/catalog/stage/` still fits at 393 px and at 1280 px.
- [x] Checked in light, dark and print.

## Comments

### 2026-12-14: approved

**Approved:** the owner asked, in the orchestrator thread on 2026-12-14, for a better interface that keeps its direction ([spec](../../stable-fast-better/spec.md), workstream 2), and the orchestrator brought this ticket into that work, phase B. Scope: this ticket's checklist only.

### 2026-12-14: resolved

**Result:** the table's layout works as browsers specify: each column gets at least its narrowest unbreakable piece, and the space in `← s` was the Top column's only break, so the column settled one arrow wide. Setting the Stage's cells on one line would have fixed the arrow but pushed pt-BR's role column ("endereço de retorno") past 393 px, so the fix is the marker itself: MEPA writes it with a no-break space, `←\u00a0s`. The check compares a table as written with the first example's last step as the cells read (`custom-build-runs.ts` reads a no-break space as a space), so a table written with `← s` still matches; seam 1's two MEPA fixtures, written that way, pass. On screen the step's text is shown, and in print the table as written, as before.

**Commits:** `17a3e0a`.

**Validation:** A probe steps both of `/catalog/mepa/`'s Stages (pt-BR and English) through every step at 320 px and 393 px and finds the arrow on one line in every step. At 393 px neither table scrolls (`probe-mepa-after.json`); at 320 and 360 px both scrolled before and still do, as wide tables do, and a row there is still taller where another cell wraps. `/catalog/stage/` fits at 393 px and 1280 px (sweep clean at 34 widths), with only ticket 04's and 05's rewraps in the diff. Checked in light, dark and print (`stage-print-*`).

**Before and after:** `before|after/mepa-memory-1-393.png` (English), `mepa-memory-0-393.png` (pt-BR), `mepa-full-393-{light,dark}.png`.

**Evidence** is local and untracked, in `/home/isolino/.t3/worktrees/artifactory-oss/t3-e12d844b-91aa7fb4fff50175/.look/ui-polish/`: `before/` and `after/` hold the same shots of a build of the commit before this work (`11a8a93`) and of this branch, `pairs/` before-and-after crops, and `probe-*.json` the measurements. The build included 21 throwaway pt-BR placeholder artifacts (19 Library rows, 3 drafts, a public 12-section, 13-question artifact and its draft twin), written by a throwaway script and deleted before the check; none was committed. A pixel diff of every pair, and every changed band was traced to one of this round's tickets.

### 2026-12-14: review fixes

**Finding (independent review, accepted by the orchestrator):** the check read a no-break space as a space only in the last step's cells, not in the table as written. A Stage whose written table keeps `10 kg` together with a no-break space, in a cell no step changes, failed `pnpm check` though both read the same, since a step keeps the written text of a cell it doesn't change.

**Fix:** `writtenResultDifferences` reads both sides through one `reads`, which turns a no-break space into a space, and quotes each cell as it is. Commit `a2630c4`.

**Test:** seam 1, `tests/check/artifact-checks.test.ts` › custom builds › "compares a table as written with the first example's last step as each cell reads, a no-break space as a space". Commit `6a25630` counts the fixture's one failure line in the totals two other tests of that repo pin. Its fixture, `espacos`, writes `← s` with a space where its step writes a no-break space, `10 kg` with a no-break space that no step changes, and one cell that really differs, so the test expects exactly that one failure line. Against the comparison before the fix it failed with the extra line "the last step leaves `10 kg` … and the table as written has `10 kg`"; with the fix, the 14 custom-build tests pass in both modes.
