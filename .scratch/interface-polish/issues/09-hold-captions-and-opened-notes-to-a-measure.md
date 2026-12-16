# 09: Hold captions and opened notes to a measure

Status: resolved
Blocked by: None (can start immediately)

Design-system work: run it in a local session with impeccable, after `PRODUCT.md` and `DESIGN.md`.

**Problem:** [ticket 07](07-hold-prose-to-a-textbook-measure.md) held prose to a textbook measure, and left two smaller styles as they were: a figure's one-line caption in condensed Archivo runs to about 88 characters, and a note opened under its paragraph (below 80rem) to about 86. Both are set at 0.85em across the column. Ticket 07's "Left as they are" gives the case for leaving them, and says a later ticket can cap them if the owner wants. The owner does.

**What to build:** a measure for figure captions and for notes opened under their paragraph, so neither runs much past a textbook's line, with everything else as it is.

- [x] Line lengths measured before and after, longest and typical, for captions (one-line and wrapped) and opened notes, in Portuguese and English, on the sample and the catalog at 1024, 1280, 1440 and 1920 px.
- [x] The measure chosen with impeccable, with its reason. It may be the prose measure or one of its own. How a capped caption sits under a wider figure, centred or set to the left edge, is decided by DESIGN.md's figure rules.
- [x] Only captions and opened notes change: prose, figures, Stages, D2 diagrams, tables, code, the margin's notes at 80rem and up, the rail, the running head and the phone layout stay pixel-identical, and nothing changes at 393 px or 320 px unless a caption or note there ran past the new measure.
- [x] DESIGN.md (and `.impeccable/design.json`) state the rule and its reason.
- [x] Before and after shots of the sample and the catalog at 1024, 1280, 1440 and 1920 px, light and dark, and at 320 and 393 px, with every changed region in the pixel diff explained.
- [x] No sideways scroll from 320 to 1920 px, at 100% and 200% text; print no worse.
- [x] The owner confirms the shots before merge (notes only; see the 2026-12-16 decision).

## Comments

### 2026-12-16: approved

**Approved:** the owner agreed, in the orchestrator thread (`11d25e9d-4a87-4999-ba7d-33fecc521dca`) on 2026-12-16, to ticket 07's follow-up: cap figure captions and notes opened under their paragraph. The owner confirmed that this work may change files outside `artifacts/`. Scope: the caption and opened-note rules in the design system and `src/`, DESIGN.md and `.impeccable/design.json`. The owner confirms the shots before merge.

**Unresolved (the owner):** confirm the before and after shots. It blocks merging this ticket only.

### 2026-12-16: claimed

**Claimed** by the design sub-agent on branch `t3/caption-note-measure`, under the approval above. Scope: the caption and opened-note rules only.

### 2026-12-16: done, waiting on the owner's confirmation

**Measured first.** Both styles ran across the whole 592 px column, so their line came from their size, not a measure. A caption is Archivo at 88%, 500, 0.875rem (14 px); an opened note is STIX Two Text at 0.85em of the 19 px body (16.15 px), 1.45 leading. Both faces set about 0.43em a character, so 592 px held about 100 characters of caption and 86 of note, against the prose's 70. Lines were counted on the sample, two throwaway placeholders (pt-BR and English, with one-line and wrapped captions, a diagram and five notes each, never committed) and the catalog (`/catalog/` in English and pt-BR, `/catalog/stage/`, `/catalog/mepa/`, `/catalog/unanswered/`, `/catalog/short/`). A note opens under its paragraph only below 80rem, so among the desktop widths that's 1024 px. The numbers below are full lines: a one-line caption counts as one, and a block's last line doesn't.

| Text, 1024 to 1920 px | Before: median / 90th percentile / longest | After |
| --- | --- | --- |
| One-line captions, English | 60 / 91 / 99 | 47 / 68 / 69 |
| One-line captions, pt-BR | 64 / 93 / 93 | 62 / 67 / 67 |
| Wrapped captions, English | 92 / 103 / 103 | 68 / 73 / 73 |
| Wrapped captions, pt-BR | 95 / 103 / 103 | 64 / 69 / 69 |
| Opened notes (1024 px), English | 83 / 86 / 86 | 67 / 73 / 73 |
| Opened notes (1024 px), pt-BR | 82 / 83 / 83 | 67 / 71 / 71 |
| Notes in the notes column (1280 px up) | 25–26 / 29–32 / 32–34 | unchanged |
| Print (A4, 718 px): captions / opened notes | longest 123 / 103 | 73 / 70 |

The widest caption line goes from 587 to 418 px, the widest opened note from 586 to 484. At 393 and 320 px the column (353 and 280 px) is narrower than the new measure, so no line there changes. Every caption one line long before and 69 characters or fewer stays on one line: all of the sample's one-line captions and the catalog's on `/catalog/` and `/catalog/unanswered/`.

**Decision: a small measure of its own, 30em of the text's own size** (`--measure-small` in `tokens.css`): about 420 px for a caption and 485 px for an opened note, worked out with impeccable's typeset pass and `better-typography`'s 60–75. The prose measure itself, 37rem, would have kept both at 592 px and changed nothing. Since both faces set about 0.43em a character, one value in em gives each style the prose's line, about 70 characters, 73 at most, in Portuguese as in English. It also follows the text when the default font grows, and holds on paper. A caption under a wider drawing sets from the text edge, as DESIGN.md's figure rule and the Text Edge Rule set every line in the column: never centred, so its number stands on the edge the text starts on. An opened note's text stops at the measure, and its two rules still run the column. Both come from `padding-inline-end: max(0px, 100% - var(--measure-small))`, not a maximum size, so the rules and a `beside` Stage's caption line keep their full width. Print keeps the measure too, so its captions and notes go from 123 and 103 characters to 73 and 70.

**Docs.** DESIGN.md: the frontmatter's `measure-small`, Body, Caption, Print, the Measure Rule (a second paragraph: the small measure and its reason), Notes and Figures and diagrams. `.impeccable/design.json`: Caption's and Body's purposes, the Note Marker and the Measure Rule. COMPONENTS.md doesn't change: no doc comment did.

**Commits:** `53509e3` (the measure: `tokens.css`, `figure.css`, `Note.astro`), `c2642bc` (DESIGN.md and `.impeccable/design.json`).

**Shared parts:** `tokens.css` and `figure.css`, which frames `Figure`, `Diagram` and `Stage`. All three were checked: on the sample, `/catalog/` (figures and diagrams), `/catalog/stage/` (Stages, `beside` included) and `/catalog/mepa/` (a Stage with code). `Note.astro` stays inside its own component.

**Validation.**
- Shots: 186 pairs. The sample, both placeholders, `/catalog/` in English and pt-BR, `/catalog/stage/`, `/catalog/mepa/`, `/catalog/unanswered/`, `/catalog/short/`, `/catalog/many-questions/`, the Library and the drafts page, at 320, 393, 1024, 1280, 1440 and 1920 px, light and dark, full page. Each is shot with notes as the page opens, again with every visible marker opened, and once in print (718 px). Before is a build of `main` (`d5437a8`); after is a build of this branch, which matches HEAD's build except for its random build id. 129 pairs are byte-identical: every 320 and 393 px shot (folded and opened), and every pair from the Library, the drafts page, `/catalog/short/`, `/catalog/unanswered/` and `/catalog/many-questions/`.
- The 57 that changed, every changed region explained. A caption line is 19.6 px and a note line 23.4 px, so what follows a caption or note that gained a line moves by a fraction of a pixel. The browser then draws it again with different anti-aliasing, so a plain diff can't show it unchanged. For each changed pair, before was shot again with each caption and opened note held at the height it has after, so everything else stands exactly where it stands after. Across all 57, **0 pixels differ outside the captions and opened notes**. The other changes are the rewrapped captions and notes themselves, and the page growing by their added lines (the placeholders by 58 to 144 px, `/catalog/stage/` by 79, `/catalog/mepa/` by 39, the sample by 72 with notes opened and 95 in print, not at all on desktop as it opens).
- Geometry, as a second check: 104,095 element boxes over 99 page views. Outside captions and opened notes, every box keeps its x, width and height and moves by exactly the height the captions and notes above it gained. 0 off.
- No sideways scroll from 320 to 1920 px in 40 px steps and 393, at 100% and 200% text (the browser's default font size), with notes opened, on 12 pages, before and after.
- impeccable's mechanical type scan of the three files: one advisory, the note marker's 0.75rem, which is older than this ticket.
- `pnpm check`, full, on the commit that adds this comment.

**For the owner, not blocking:** a caption just past the measure now wraps a word or two onto a second line. On `/catalog/stage/` that leaves three captions ending on one word at 1024 px and up, such as "An automaton that accepts the words with an even number of / b's." Before, there were none there. Across the placeholders the count falls from three to one, and phones already have such captions (`/catalog/stage/` at 320 px: 5, `/catalog/` at 393 px: 3, the sample at 393 px: 2). Captions wrap as they come, as all frame text does. Giving them the pretty wrapping style that paragraphs, notes and step captions have would fix every one, but it would rewrap those phone captions too. So it would be a change of its own, if the owner wants it.

**Evidence** is local and untracked, in `.look/caption-note-measure/` of this worktree. `compare.html` is the comparison page: before and after crops of every changed caption and note, the whole pages and the diffs, with filters for page, width, theme and state. Also there: `before/`, `after/`, `matched/` (before at the after heights, and the diffs), `crops/`, `lines-*.json` and `.txt`, `regions.*`, `matched.*`, `geometry.*`, `sweep-*`, `pretty-*.json`, `placeholders/` and `tools/`.

**Unresolved (the owner):** confirm the shots in `compare.html`. It blocks merging this ticket only.

### 2026-12-16: verified

An independent verifier (Claude Code Opus 5.5) reviewed `main...7ffd02e`. Verdict: merge after fixes.

- **Confirmed:** it built `main` (`1abc43e`) and the branch separately. Apart from asset hashes, the built HTML differs only by the two new declarations. It took 119 views of 7 pages at 320, 393, 1024, 1280 and 1920 px, light and dark, with notes as the page opens and opened, and in print:
  - **Layout:** outside captions and opened notes, no box changed x, width or height. Each moved down by exactly what the captions and notes above it gained.
  - **Pixels:** with those held at their new height and their text hidden, all 119 pairs were byte-identical.
  - **Line lengths:** captions reach at most 73 characters; opened notes 60–73, or 75 on a line with inline math. Before, they reached 114 and 108.
  - **Sideways scroll:** none in 588 views from 320 to 1920 px at 100% and 200% text.
  - **The padding:** it never shows, since neither element has a background, side border, hit area or focus ring.
- **Fixed, low:** the Measure Rule credited the caption's left alignment to the Text Edge Rule, which governs rules, not lines, while equations and drawings are centred. `DESIGN.md` and `.impeccable/design.json` now say "as the column's running text does".

The orchestrator applied the fix and rebased onto `main` (`1abc43e`). The owner's confirmation of the shots is still due.

### 2026-12-16: the owner's decision, notes only

**Approved:** the owner, shown the before-and-after shots in the orchestrator thread (`11d25e9d-4a87-4999-ba7d-33fecc521dca`) on 2026-12-16, kept the small measure on opened notes only. This supersedes the **Unresolved** above. Captions run the whole column again, as on `main`, for two reasons:
- most captions are a line or two, read at a glance, so a shorter line gains them little;
- capping them left lone words on their second line, such as "…an even number of / b's." on `/catalog/stage/`.

**Result:**
- `figure.css` is back to `main`'s, byte for byte.
- `--measure-small` and its use on `.note-text` in `Note.astro` stay as verified.
- `DESIGN.md` and `.impeccable/design.json` describe notes only, and say why captions run the column.
- The caption rows of the line-length table above, and the caption crops on the comparison page, now record the option the owner turned down. The notes' numbers, and the verification of everything outside captions and notes, still hold.

The lone-word follow-up for captions on `main`, on phones, is not filed. It isn't a regression, and the owner hasn't asked for it.
