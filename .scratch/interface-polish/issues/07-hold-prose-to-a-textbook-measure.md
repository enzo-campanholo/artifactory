# 07: Hold prose to a textbook measure

Status: resolved
Blocked by: None (can start immediately)

Design-system work: run it in a local session with impeccable, after `PRODUCT.md` and `DESIGN.md`.

**Problem:** at 1280 px some lines of an artifact's prose run to about 89 characters, past the 60–75 a reading measure allows. Evidence: the phase A audit, item 9.

**What to build:** measure the artifact's lines and decide whether the measure stands. If it doesn't, change only the measure, so prose reads at a textbook's line length while everything else in the world stays as it is.

- [x] Line lengths measured, longest and typical, for prose, lists, step captions, question text and notes, in Portuguese and English, on the sample and the catalog at 1024, 1280, 1440 and 1920 px, with where the measure comes from.
- [x] A decision, recorded here: keep the measure (wontfix, with the reasons) or change it.
- [x] If changed: the type size, the leading, the margin's numbers, the rail, the running head and the phone layout stay as they are, and nothing changes at 393 px or 320 px.
- [x] If changed: prose, figures, Stages, D2 diagrams, tables and code line up with each other and with the margin, and this ticket says whether wide blocks keep a wider column.
- [x] If changed: DESIGN.md (and `.impeccable/design.json`) state the rule and its reason.
- [x] Before and after shots of the sample and the catalog at 1024, 1280, 1440 and 1920 px, light and dark, and at 320 and 393 px (pixel-identical), with every changed region in the pixel diff explained.
- [x] No sideways scroll from 320 to 1920 px, at 100% and 200% text; print no worse.

## Comments

### 2026-12-15: approved and claimed

**Approved:** the owner asked, in the orchestrator thread on 2026-12-14, for a better interface that keeps its direction ([spec](../../stable-fast-better/spec.md), workstream 2). This is audit item 9 of the [spec's "interface, phase A" comment](../../stable-fast-better/spec.md#2026-12-14-interface-phase-a-audit-and-prototypes), and the orchestrator delegated it with the measure left to this ticket's call (DESIGN.md owns it). The owner confirmed that this work may change files outside `artifacts/`. Scope: this ticket's checklist only.

**Claimed** by the design sub-agent on branch `t3/interface-prose-measure`.

### 2026-12-15: resolved

**Measured first.** The measure is `--measure` (42.5rem, `tokens.css`): the artifact grid's column track (`ArtifactFrame.astro`, one, three and five tracks), the Library's `.page`, the contents sheet and the catalog's intro. It doesn't grow with the screen: at 1024, 1440 and 1920 px the column is 680 px, and at 1280 px, where the five tracks just fit, 676. What grows a line is the type: the body is 19 px STIX Two Text from about 460 px up (`--font-size-body` clamps there), and 680 px holds 35.8 em of it, about 81 characters of running text. Full lines (not a paragraph's last, no formula), pooled over the sample, two throwaway placeholders (pt-BR and English, with lists, notes, step captions and questions) and five catalog pages, identical at 1024, 1440 and 1920 px and within a character at 1280:

| Text | Before: median / 90th percentile / longest | After |
| --- | --- | --- |
| Prose, English | 82 / 86 / 91 | 71 / 75 / 78 |
| Prose, pt-BR | 79 / 83 / 85 | 69 / 72 / 74 |
| Questions (prompts, options, model answers) | 73–76 / 75–77 / 77 | 62–63 / 65–67 / 67 |
| Step captions (Stepper, Stage) | 72–74 / 74–75 / 75 | 59–60 / 63–65 / 65 |
| List items | 78 | 67 |
| A note opened under its paragraph (below 80rem), 0.85em | 92–94 / 96–102 / 102 | 79–83 / 84–86 / 86 |
| A note in the notes column (80rem up) | 24–29 / 27–33 / 34 | unchanged |

Lines holding a formula count it roughly and run to 96 before, 87 after. At 393 and 320 px nothing changes (column 353 px, about 42 characters).

**Decision: change it, to 37rem.** The prose ran past 75 on most lines, not only at the edge: a median of 80 to 83 and a longest of 91. The 1.6 leading and 19 px size are generous, but they make the page's colour, not its line: a maths textbook's type area holds about 60 to 70 characters, and both `better-typography` and impeccable's craft floor put long-form text at 60 to 75 (65 to 75). 37rem (592 px) brings the median to 69–71 and the longest full line to 78, in both languages, and leaves the type size, the leading, the rail, the gaps, the notes column, the hang of the margin's numbers, the running head's height and the phone layout as they were (`align-*.json`).

**Wide blocks follow the prose.** A trial at 1440 px (`try/`) set (a) the whole column at 37rem beside (b) a 37rem cap on running text with blocks kept at 42.5rem. (b) left every paragraph about 90 px short of the running head, the section rules and the question boxes, so the page read as mis-set; (a) keeps one type area and one right edge, as a printed page has. So everything in the column holds to the measure: running head, rules, prose, questions, code, tables, figures, D2 diagrams and Stages. Code or a table wider than the column scrolls sideways as it already did, and a figure scales down. The one casualty was `beside`: a Stage's drawing, 24 px and its table must now come to 592 px or less, so the catalog's Prim graph (420 px beside a 177–190 px table, 634 px) stacked on every screen. The catalog's graph is now 368 wide, its vertices and labels at their own sizes, so the catalog shows the beside state again; the Stage's doc comment gives the new bound. An owner's artifact with a wider `beside` drawing now sets its table under the drawing on desktop, as it already did on a tablet, and stays usable.

**Print.** The Library's column and the catalog's intro took the measure in print too, and at 37rem printed as a centred 592 px block on A4; they now take the paper's width on paper, as an artifact's column does, so every print but the catalog Stage page's is pixel-identical to before.

**Docs.** DESIGN.md: the frontmatter's `measure`, Body, Layout, Print, and a new Measure Rule under Layout saying the rule and its reason; `.impeccable/design.json` (Body's purpose and the Measure Rule) and the artifact page's surface brief (the 1440 grid) with it; `COMPONENTS.md` regenerated.

**Commits:** `f0ac6dd` (the measure), `d3ea1d5` (the catalog's Prim graph), `79e4c93` (print), `9ff98de` (DESIGN.md's print line).

**Shared parts:** `tokens.css` and `page.css` (`.page`, which only `LibraryLayout` uses). The measure reaches every component in the column; checked on the sample and on `/catalog/`, `/catalog/stage/`, `/catalog/mepa/`, `/catalog/unanswered/`, `/catalog/short/`, the Library and the drafts page.

**Validation.**
- Shots of the sample, both placeholders, `/catalog/` (en and pt-BR), `/catalog/stage/`, `/catalog/mepa/`, `/catalog/unanswered/`, `/catalog/short/`, the Library and the drafts page at 320, 393, 1024, 1280, 1440 and 1920 px, light and dark, full page, and in print (718 px, A4 less margins): `before/` (a build of `af6dd05`), `after/` (the measure alone, `f0ac6dd`), `graph/` and `final/` (this branch).
- Pixel diff of every pair (`pixdiff-*.json`, `diff*/`). Measure alone against before: every 320 and 393 px shot identical (44 of 44), and every artifact's print. Final against before: 50 of 143 identical; the 320 and 393 px shots and the print of `/catalog/stage/` change only because its graph changed (drawn larger at the phone's scale, the page 64 to 85 px taller), and every other phone shot and print is identical. At 1024 px and up every page changes everywhere, and every change is one of three: the column is 592 px, not 680 (676 at 1280), with everything in it rewrapped; the grid, centred, moves 44 px right (42 at 1280), the rail and notes column with it at their own widths; and the page grows by the extra lines (the sample by about 700 px). `align-final.txt` checks it: every block starts on the text edge and ends on the column's right edge, the numbers hang 24 px left, and the type sizes, leading, rail width, gaps and masthead height are the same as before. `/catalog/unanswered/` grows shorter by 8 px where a prompt and an option rewrapped.
- No sideways scroll from 320 to 1920 px in 40 px steps and 393, at 100% and 200% text (the browser's default font size, CDP `Page.setFontSizes`), on twelve pages, before and after (`sweep-*.txt`).
- `pnpm check`, full, 0 failures, on the commit that closes this ticket.

**Left as they are:** a figure's one-line caption in condensed Archivo runs to 88 characters, and a note opened under its paragraph below 80rem to 86, at 0.85em across the column as a textbook's footnote runs the full type area. Neither is prose at the body size, so this ticket leaves them; a later ticket can cap them if the owner wants.

**Evidence** is local and untracked, in `.look/prose-measure/` of this worktree: `before/`, `after/`, `graph/`, `final/`, `pairs/` (before and after crops), `try/` (the two candidates), `lines-*.json` and `summary.md` (line lengths), `blocks-before.txt` (the natural widths of wide blocks), `align-*`, `sweep-*`, `pixdiff-*` and `tools/`. The builds included two throwaway placeholder artifacts, a pt-BR and an English one, deleted before the check and never committed.

### 2026-12-15: the owner's decision

**Approved:** the 37rem measure, with wide blocks following the prose. The owner was shown the before-and-after shots at 1440 px and the `beside` trade-off, and agreed in the orchestrator thread. Where a `beside` Stage's drawing and table no longer fit side by side in 37rem, the table goes under the drawing on desktop, as it already does on a tablet. That affects two Stages in one of the owner's artifacts. The other options were rejected:
- a `beside` Stage wider than the text;
- keeping 42.5rem.
