---
name: artifactory design system
description: The technical standard. A study artifact reads like a norm you could cite, numbered clause by clause, in black ink on white with rules for structure.
colors:
  surface: "#fff"
  surface-subtle: "#f0f0f0"
  text: "#111"
  text-hover: "#3a3a3a"
  text-muted: "#5c5c5c"
  border: "#c8c8c8"
  veil: "rgb(17 17 17 / 45%)"
  surface-dark: "#121212"
  surface-subtle-dark: "#262626"
  text-dark: "#ededed"
  text-hover-dark: "#c4c4c4"
  text-muted-dark: "#a3a3a3"
  border-dark: "#474747"
  veil-dark: "rgb(0 0 0 / 65%)"
typography:
  display:
    fontFamily: "Archivo Variable, Archivo, Arial Narrow, sans-serif"
    fontSize: "clamp(2.375rem, 1.9rem + 1.9vw, 3.125rem)"
    fontWeight: 700
    lineHeight: 1.04
    letterSpacing: "-0.012em"
    fontVariation: "\"wdth\" 80"
  close:
    fontFamily: "Archivo Variable, Archivo, Arial Narrow, sans-serif"
    fontSize: "clamp(1.625rem, 1.45rem + 0.6vw, 1.875rem)"
    fontWeight: 700
    lineHeight: 1.2
    fontVariation: "\"wdth\" 80"
  headline:
    fontFamily: "Archivo Variable, Archivo, Arial Narrow, sans-serif"
    fontSize: "clamp(1.5rem, 1.35rem + 0.6vw, 1.6875rem)"
    fontWeight: 700
    lineHeight: 1.2
    fontVariation: "\"wdth\" 88"
  title:
    fontFamily: "Archivo Variable, Archivo, Arial Narrow, sans-serif"
    fontSize: "1.3125rem"
    fontWeight: 700
    lineHeight: 1.25
    fontVariation: "\"wdth\" 88"
  subject:
    fontFamily: "Archivo Variable, Archivo, Arial Narrow, sans-serif"
    fontSize: "clamp(1.25rem, 1.1rem + 0.5vw, 1.5rem)"
    fontWeight: 800
    lineHeight: 1.3
    fontVariation: "\"wdth\" 72"
  frame:
    fontFamily: "Archivo Variable, Archivo, Arial Narrow, sans-serif"
    fontSize: "1rem"
    fontWeight: 500
    lineHeight: 1.3
    fontVariation: "\"wdth\" 88"
  frame-small:
    fontFamily: "Archivo Variable, Archivo, Arial Narrow, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 500
    lineHeight: 1.3
    fontVariation: "\"wdth\" 88"
  caption:
    fontFamily: "Archivo Variable, Archivo, Arial Narrow, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.4
    fontVariation: "\"wdth\" 88"
  label:
    fontFamily: "Archivo Variable, Archivo, Arial Narrow, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 700
    lineHeight: 1.6
    letterSpacing: "0.08em"
    fontVariation: "\"wdth\" 88"
  body:
    fontFamily: "STIX Two Text Variable, STIX Two Text, Georgia, serif"
    fontSize: "clamp(1.125rem, 1.05rem + 0.3vw, 1.1875rem)"
    fontWeight: 400
    lineHeight: 1.6
  code:
    fontFamily: "Recursive Variable, ui-monospace, monospace"
    fontSize: "0.82em"
    fontWeight: 400
    lineHeight: 1.6
    fontVariation: "\"MONO\" 1"
  math:
    fontFamily: "STIX Two Math, STIX Two Math Alphabets, STIX Two Math Full, math"
    fontSize: "1.1em"
    fontWeight: 400
rounded:
  none: "0"
spacing:
  space-1: "0.25rem"
  space-2: "0.5rem"
  space-3: "1rem"
  space-4: "1.5rem"
  space-5: "2.5rem"
  space-6: "4rem"
  inset: "0.625rem"
  gutter: "1.25rem"
  measure: "37rem"
  measure-small: "30em"
  hang: "1.5rem"
  target: "2.75rem"
  sign-size: "1.25rem"
  block-clearance: "2.75rem"
  rule: "1px"
  stroke: "2px"
  rule-heavy: "4px"
  underline: "1.5px"
  underline-hover: "3px"
components:
  button-filled:
    backgroundColor: "{colors.text}"
    textColor: "{colors.surface}"
    typography: "{typography.frame}"
    rounded: "{rounded.none}"
    padding: "0 1.125rem"
    height: "{spacing.target}"
  button-filled-hover:
    backgroundColor: "{colors.text-hover}"
    textColor: "{colors.surface}"
  button-filled-disabled:
    textColor: "{colors.text-muted}"
  button-outline:
    textColor: "{colors.text}"
    typography: "{typography.frame}"
    rounded: "{rounded.none}"
    padding: "0 1.125rem"
    height: "{spacing.target}"
  button-outline-hover:
    backgroundColor: "{colors.surface-subtle}"
    textColor: "{colors.text}"
  text-action:
    textColor: "{colors.text}"
    typography: "{typography.frame}"
    height: "{spacing.target}"
  text-action-disabled:
    textColor: "{colors.text-muted}"
  section-row:
    textColor: "{colors.text}"
    typography: "{typography.frame}"
    padding: "0.375rem 0.625rem"
    height: "{spacing.target}"
  section-row-current:
    backgroundColor: "{colors.text}"
    textColor: "{colors.surface}"
  question-box:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.none}"
    padding: "1rem 1.375rem 1.25rem"
  option:
    textColor: "{colors.text}"
    typography: "{typography.body}"
    padding: "0.25rem 0.5rem"
    height: "{spacing.target}"
  option-hover:
    backgroundColor: "{colors.surface-subtle}"
  choice-box:
    rounded: "{rounded.none}"
    size: "1.125rem"
  answer-field:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    typography: "{typography.body}"
    rounded: "{rounded.none}"
    padding: "0.625rem 0.875rem"
  numeric-field:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    typography: "{typography.body}"
    rounded: "{rounded.none}"
    padding: "0 0.875rem"
    height: "{spacing.target}"
    width: "16rem"
  state-notice:
    backgroundColor: "{colors.surface-subtle}"
    textColor: "{colors.text}"
    typography: "{typography.frame-small}"
    padding: "0.25rem 1rem"
  note-marker:
    textColor: "{colors.text}"
    rounded: "{rounded.none}"
    padding: "0 0.375rem"
  note-marker-open:
    backgroundColor: "{colors.text}"
    textColor: "{colors.surface}"
  code-block:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    typography: "{typography.code}"
    padding: "1rem 0.625rem"
  inline-code:
    backgroundColor: "{colors.surface-subtle}"
    textColor: "{colors.text}"
    padding: "0.08em 0.3em"
  library-row:
    textColor: "{colors.text}"
    typography: "{typography.frame-small}"
    padding: "0.75rem 0.625rem 0.875rem"
  library-line:
    textColor: "{colors.text}"
    typography: "{typography.title}"
    padding: "0.5rem 0.625rem"
    height: "{spacing.target}"
  stage-option:
    textColor: "{colors.text}"
    typography: "{typography.frame}"
    rounded: "{rounded.none}"
    padding: "0 0.625rem"
    height: "{spacing.target}"
  stage-option-chosen:
    backgroundColor: "{colors.text}"
    textColor: "{colors.surface}"
  stage-mark-reversed:
    backgroundColor: "{colors.text}"
    textColor: "{colors.surface}"
  stage-mark-muted:
    textColor: "{colors.text-muted}"
  stage-part-hover:
    backgroundColor: "{colors.surface-subtle}"
  stage-field:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    typography: "{typography.body}"
    rounded: "{rounded.none}"
    padding: "0 0.625rem"
    height: "{spacing.target}"
  statement-label:
    textColor: "{colors.text}"
    typography: "{typography.frame}"
  proof-end:
    textColor: "{colors.text}"
    rounded: "{rounded.none}"
    size: "0.625rem"
---

# Design System: artifactory design system

Readers: platform agents building this package. Artifact agents never read this file; they read `COMPONENTS.md`. The frontmatter is normative and mirrors `src/tokens.css`. Every colour key without `-dark` is the light value of a `light-dark()` pair; its `-dark` sibling is the dark value of the same custom property (`surface` and `surface-dark` are both `--color-surface`). Archivo's `fontVariation` `"wdth"` is set in code with `font-stretch` (`--font-stretch-frame` 88%, `--font-stretch-title` 80%, `--font-stretch-subject` 72%). Use the custom properties in code, never the hex.

## Overview

**Creative North Star: "The Technical Standard"**

A study artifact is a technical standard: an ABNT or ISO norm, set in black on white, numbered clause by clause, with rules for structure. A running head sits over a heavy rule, the subject and date sit between thin rules, every section and paragraph carries its number in the margin, notes stand beside the line they annotate, equations and figures are numbered, and each question is a ruled form. The owner sees where they stopped as a position and leaves knowing what to revisit, never a score.

One ink on one ground. A narrow grotesque (Archivo, condensed by `font-stretch`) sets the frame: masthead, headings, numbers, labels, buttons. A book face with a matching math font (STIX Two Text and STIX Two Math) sets the copy. Structure is drawn only with straight rules at three weights and square boxes; nothing is rounded, nothing casts a shadow, and the only fills are the reversed current row, the filled button and the grey of what sits in the background.

The world refuses the docs-site page (sans throughout, a contents tree marked by a coloured left border, rounded cards), the SaaS course page and the blog article (see `PRODUCT.md`).

**Key Characteristics:**
- Ink #111 on white, no hue; grey only for what is unavailable or in the background.
- Archivo, condensed, sets the frame; STIX Two Text sets the copy; Recursive in mono mode sets code.
- Rules at 1px, 2px and 4px carry all structure; corners are square.
- Sections, clauses (statements among them), equations and figures are numbered by the page, in the margin or beside the formula.
- State is a line form or a drawn sign, never a hue.
- Every interactive cell is at least 44px; blocks stand 44px clear.

## Colors

One ink, one ground, one grey for what is unavailable. Light leads; print forces light. Dark mode was derived from the light rules (white ink on near-black, the same rules, no colour), and the owner has approved it. Every page follows the device's light or dark preference until the owner presses the eye in the running head: that choice overrides the device on this device only, until a press back or a change in the device's preference forgets it. Print still forces light, and the favicon keeps following the device.

### Primary
- **Standard Ink** (`text`, `text-dark`): every word, every rule, every box, the filled button, the reversed current row, the chosen box, focus outlines, caret, `accent-color`, text selection (reversed). 18.88:1 on white, 16.0:1 on near-black. Code keywords, functions, strings and constants are this ink too: the `--color-code-*` tokens are aliases, and only comments go grey.
- **Pressed Ink** (`text-hover`, `text-hover-dark`): the filled button's hover only, ink lifted one step. Never text on its own.

### Neutral
- **Sheet** (`surface`, `surface-dark`): the ground. Page, question boxes, code blocks, the phone bar, the contents sheet, the answer field, text on a filled button or reversed row.
- **Wiped Grey** (`surface-subtle`, `surface-subtle-dark`): the background fill. The state notice band, inline code, option hover, the outline button's hover, a Stage's clickable drawn part on hover, an unopened note marker's hover, figure `tint` and D2 light fills.
- **Unavailable Grey** (`text-muted`, `text-muted-dark`): what cannot be used now. Disabled buttons and text actions, code line numbers and comments. 6.69:1 on white (5.87:1 on the wiped grey), 7.43:1 on near-black, so it is still legible text.
- **Figure Grey** (`border`, `border-dark`): neutrals inside figures and D2 (`N4`, `N5`, `B3`). 1.67:1, so never text, never a control's edge, never a rule in the frame.
- **Veil** (`veil`, `veil-dark`): the backdrop under the contents sheet, the one layer that darkens.

### Named Rules
**The One Ink Rule.** Ink on paper, nothing else. No hue anywhere: not for links, state, emphasis, code or figures; the figure classes `fill-accent` and `stroke-accent` paint ink. A new colour is a token change the owner approves, never a component's choice.

**The One Grey Rule.** Grey means unavailable or background, and there is one grey for unavailable (`text-muted`). Don't stack fades: a muted element is not also faded. Nothing fades while it waits: the artifact page paints in ink from its first frame. Code lines outside a stepper's step, or outside the lines a plain code block marks with `{…}`, are not a faded region: they take the one grey, comments and line numbers included, and GrayText in forced colours. A Stage's `muted` mark is this grey's "unavailable": an edge that can no longer join, a row already settled.

**The Shape, Not Hue, Rule.** State is a line form or a drawn sign: dashed while saving or unavailable, dotted with "!" when not saved, a filled square for the choice, a tick for right, a cross for wrong. A state readable only by its colour is a bug, and with one ink there is no colour to fall back on. A Stage's `dashed` mark extends the dash from controls to content: dashed means not settled, so a candidate edge or a provisional key is dashed.

**The Swatch Rule.** When colour is the subject (a graph or map colouring, an edge colouring, a red-black tree, tri-colour marking), each colour is a swatch: one of six hatchings in ink on the ground, in swatch order diagonal lines `/`, diagonal lines `\`, cross-hatch (both diagonals), horizontal lines, vertical lines and dots, `fill-swatch-1` to `fill-swatch-6` ([ADR 0009](../docs/adr/0009-colour-as-the-subject-is-drawn-as-swatches.md)). The One Ink and Shape, Not Hue Rules stand: a swatch is a shape in the one ink, never a hue. Ground means uncoloured, so no swatch is ink, wiped grey, grey or figure grey, which are `reversed`, hover, `muted` and too faint. The label is the colour: every coloured part names its colour in one or two characters on a square ground plate, and the hatching repeats it so the eye groups parts at a glance. An area (a vertex, a region) takes its swatch and its label; an edge takes the label only, at its midpoint, because no line form ever stands for a colour: solid, dashed, 4px and grey stay the marks'. At most six to a drawing; a seventh joins by proposal. Swatches live in Figures and Stage drawings, never a Stepper or D2. Each hatching is drawn in the drawing's units on a 6-unit tile: lines 1.5 wide and 6 apart in every direction, the cross-hatch both diagonals at that spacing, dots 2.8 across on a 6-unit lattice turned 45°, so all six tell apart on a 2.75rem vertex at a figure's smallest scale (two thirds), around the label's plate: an 18-unit square when every label in the drawing is one character, 24 when any has two, under labels set at 15 units (Archivo, measured: one character at most 13 units wide, two up to 25). A hatching is a fill, not a rule, so the Three Weights Rule doesn't govern its lines (as with the proof's end square). It follows the theme through the tokens, prints as written in light, and paints CanvasText on Canvas in forced colours.

## Typography

**Display Font:** Archivo Variable (the frame; Arial Narrow fallback), condensed with `font-stretch`
**Body Font:** STIX Two Text Variable (Georgia fallback)
**Mono Font:** Recursive Variable with `"MONO" 1` (ui-monospace fallback)
**Math Font:** STIX Two Math, loaded in parts by `math.css`: a build-time site cut of the symbols the built site's formulas use plus every stretchy operator, backed by the static core, one file per math alphabet (script, fraktur, double-struck, sans-serif, monospace), and the full font for rarer symbols

**Character:** The narrow grotesque of a standards body's masthead over the book face of a printed reference, so the frame reads as apparatus and the copy as text; prose and formulas share one hand.

### Hierarchy
- **Display** (700, `--font-size-heading-1`, 1.04, -0.012em, 80% wide): the artifact title and the Library's page heading only.
- **Close** (700, `--font-size-close`, 80% wide): the end of the page's heading ("Para revisar").
- **Subject** (800, `--font-size-subject`, 72% wide): the subject in the masthead's ident row, the one place the frame goes heaviest and narrowest. The contents sheet's heading uses 800 at 80%.
- **Headline** (700, `--font-size-heading-2`, 1.2, 88% wide): h2 section openers, numbered; 1.5rem on the phone. The titles of the Library's In progress rows use this size at 80% wide; its list of every artifact sets them at the Title size, 80% wide.
- **Title** (700, `--font-size-heading-3`, 1.25): h3, numbered as a clause.
- **Body** (400, strong 600, `--font-size-body`, 1.6): prose, prompts, options, the answer field, within the 37rem measure (see The Measure Rule). A note's text is 0.85em at 1.45, opened under its paragraph within the small measure.
- **Frame** (500, numbers 600, strong 700, 1rem / small 0.9375rem, 1.3): running head, ident row, contents rows, buttons, text actions, notices, history, the stepper counter, clause and equation numbers, option letters, a statement's, solution's or proof's run-in label.
- **Caption** (500, number 700, 0.875rem): figure and diagram captions (within the small measure, see The Measure Rule), the answer fields' label (600), the model answer's and the explanation's headings and the right answer's label (700).
- **Label** (700, 0.8125rem, +0.08em, uppercase): the heading of a ruled list ("Sumário", "Suas tentativas", and the Library's "In progress", "To revisit" and "All artifacts") and a note's run-in "Nota" (0.06em).
- **Code** (400, 0.82em, 1.6): blocks and inline code.

Headings use `text-wrap: balance`. An artifact's paragraphs and list items, in prose, statements, proofs, notes, questions and step captions, use the pretty wrapping style (`text-wrap-style: pretty`), so a lone word stays off the last line where the browser can manage it; the frame, the end of the page, code and tables wrap as they come, and what keeps one line, such as a step counter, still does. Numbers, counts and dates use `tabular-nums`.

### Named Rules
**The Frame and Copy Rule.** Archivo sets only the frame, at 500, 600, 700 or 800, never 400, always condensed (88% by default, 80% for titles, 72% for the subject). It never sets prose, prompts, options or what the owner types; those are STIX Two Text, with math in STIX Two Math.

**The One Number Size Rule.** Every number below a section (clause, equation, option letter, question, figure) is the same size, 1rem in the frame. A section number takes its heading's size and weight.

**The Even Link Rule.** Links and text actions are underlined at 1.5px (`--underline`) and thicken to 3px on hover. The underline is one unbroken rule just under the descenders, never broken around g, j, p, q, y or ç, 6% of the font size below them, so prose, frame text and the Library's titles keep the same clearance. Every underline follows that one rule; none sets its own position. A link is never bolder than the text around it.

## Layout

One reading column of `--measure` (37rem), centred on the screen, with `--gutter` (1.25rem) sides and the safe-area insets.

- **Desktop (`width >= 64rem`):** a three-track grid: the rail (12rem), a 5.5rem gap and the column. Section, clause and h3 numbers hang in the gap on their text's baseline, set flush right on one edge `--hang` (1.5rem) left of the column's text edge, so each number stands the same distance from its text however many figures it has. The rail is sticky under the notices, and its main button spans the rail.
- **Wide desktop (`width >= 80rem`):** five tracks, rail | gap | column | gap | notes, with the rail and notes column at `clamp(12.5rem, 15.8vw, 14.25rem)` and the gaps at `clamp(5rem, 6.1vw, 5.5rem)`, so the column stays centred and the margins grow, not the measure. Notes sit in the right column level with their paragraph's first line.
- **Phone (below 64rem):** numbers sit inline before their text at a 2.125rem minimum, so text starts on one edge. The contents fold into one line between 2px rules under the masthead ("Sumário · N seções" / "Abrir"). A bar fixed to the bottom (4px rule on top, sheet fill) slides in when the owner scrolls up with the masthead out of view, and out when they scroll down: contents and position on the left, Next question on the right. On a screen narrower than 20rem, which only a large default font makes (320 px is 20rem at 16px), the bar takes two lines: the contents and position whole on the first, Next question on the right of the second, its label wrapping inside its box, so neither runs off the screen. It moves only after the owner's first pointer, touch, wheel or key input, so a reload restoring the scroll position doesn't slide it in. The contents open as a bottom sheet (`dialog`, max `min(85dvh, 44rem)`) over the veil, its header holding the heading on the left and the way back and Fechar on the right. The header stays at the top of the sheet while the sections scroll under its 1px rule, which is the first section's top rule, so opening the sheet on a section deep in a long list, which scrolls that section to the sheet's middle, keeps the way back and Fechar, where focus lands, in view. Questions bleed to the screen edges and lose their side borders; adjacent questions share one rule. Primary actions sit on the right.
- **Library:** the column alone; below 40rem an In progress row's status drops under its meta, and a line of the list drops its status and date under its title.
- **Print:** one column on white, as wide as the paper rather than the measure (a printed page sets its own type area), whatever theme the owner chose, its section, clause and statement numbers inline before their text at a 2.125rem minimum, as on the phone, on paper of any width, since a page has no margin past the text edge to hang them in; the rail, fold, bar, sheet, buttons, the eye, notices, a visitor's line, the way back and the end of the page don't print, nor do the Library's and the drafts page's In progress and To revisit, so their list prints alone, with its statuses. Notes print open between rules. Captions and notes keep the small measure on paper too, so they read at the same line there as on screen. The 404 prints its running head's rule and its heading.

Spacing steps are `--space-1` to `--space-6` (0.25, 0.5, 1, 1.5, 2.5, 4 rem). Sections open `--block-clearance` below what precedes them; the end of the page opens 4rem below the content.

### Named Rules
**The Measure Rule.** The column is a textbook's type area: 37rem, so the body's 19px STIX Two Text holds about 70 characters a full line (60 to 75, rarely 78), in Portuguese as in English, and questions, step captions and list items about 65. The type size and the 1.6 leading set the page's colour; the measure keeps the eye's return to the next line short, as a printed maths textbook's does. Everything in the column holds to it: the running head, every rule, prose, questions, code, tables, figures, D2 diagrams and Stages, so the page has one type area and one right edge. Nothing breaks out of it: code or a table wider than the column scrolls sideways, a figure scales down, and a `beside` Stage whose drawing, 24px and table don't fit in it sets its tables under the drawing. A wider screen widens the margins, never the measure; a narrower one narrows the column below it. The Library and the drafts page take the same column on screen, so the running head stands at the same width on every page; paper takes every page's own width (see Print).

The small measure, `--measure-small` (30em of the text's own size), holds the two smaller styles that run across the column to the same line as the prose: a figure's, diagram's or Stage's caption (Archivo at 88%, 0.875rem, about 420px) and a note opened under its paragraph (STIX Two Text at 0.85em, about 485px). Both faces set about 0.43em a character, so each holds about 70 characters a full line, 73 at most, in Portuguese as in English; across the whole column they ran to 103 and 86 characters, longer lines than the prose's in smaller type. The caption sets from the text edge, under a drawing that is often wider, as every line in the column does (the Text Edge Rule): never centred, so its number stands on the edge the column's text starts on. An opened note's text stops at the small measure while its two rules still run to the column's right edge. In em, it follows the text's size, so it holds at a larger default font and on paper, where the column is wider; where the column is narrower than it, as on a phone, the column sets the line. A note in the notes column (80rem and up) keeps that column's width.

**The Inset Rule.** Text between two rules is inset `--inset` (0.625rem) from both ends: contents rows, masthead rows, history and revisit rows, the folded contents line, Library rows, code. Boxes (buttons, stepper arrows, question boxes) sit exactly on the rule's edge.

**The Text Edge Rule.** Every horizontal rule in the column runs from the text edge to the column's right edge. Nothing pokes into the gutter; a section's number hangs outside its rule. The one exception, used sparingly, is a Stage that opts in with `beside`, its drawing and tables side by side on a wide screen: the drawing's rules run from the text edge to its own width and the tables' from `--space-4` past it to the column's right edge, their top rules on one line.

**The Clearance Rule.** A block (stepper, figure, diagram) stands `--block-clearance` (2.75rem) clear of what is above and below, so its controls never read as part of an equation and each caption belongs to its own drawing.

**The 44 px Cell Rule.** Every link, button, option, row and toggle has a hit area of at least `--target` (2.75rem).

## Elevation & Depth

Flat. There are no shadows anywhere. Something that sits over the content (the phone bar, the contents sheet, the notice band) is a sheet-filled layer with a rule on the edge it shares with the content: 4px for the bar and sheet, 2px for the notice band. The veil under the sheet is the only layer that darkens.

### Named Rules
**The Flat Sheet Rule.** Nothing casts a shadow. A layer above the content draws a rule on its shared edge.

## Shapes

Square. No element has a radius; form controls are reset to `border-radius: 0`, and `InlineSvg` strips every `rx`/`ry`, so figures and D2's rectangles, squares and containers are square whatever `style.border-radius` says. Lines come in three weights: `--rule` (1px) between rows, above sections, around code, tables, figure stages and opened notes, and under a question's header; `--stroke` (2px) for boxes (questions, buttons, the choice box, the answer field, the select), the eye's drawing, the folded contents line, focus outlines and the right edge of a sideways scroller while more of it lies past that edge; `--rule-heavy` (4px) under the running head, above the end of the page, and on the bar's and sheet's top edges. The not-saved question draws a 3px dotted border, the one exception, because a 2px dot reads as a dash. Icons are inline SVG strokes at 2 with square caps, in `currentColor`; the status signs (saving squares, "!", tick, cross) are SVG masks at one height, `--sign-size` (1.25rem), never text glyphs; the tick is `--sign-tick`, which the numeric right-answer line draws too. A proof's end square is no status sign: a 0.625rem square of ink drawn as a border, smaller than the signs so it reads as punctuation. It is a filled mark, not a rule, so the Three Weights Rule doesn't govern its border. The eye in the running head is a drawing, not an icon: a 36 × 24 almond with a ring iris, a filled pinpoint pupil and free lashes, its curves not square, but in one ink, strokes at 2 and square caps; open for light, shut for dark (raised onto the open eye's centre, so both sit on the running head's line), and still readable as open or shut in forced colours. The lashes never leave it as the lid moves. The upper lashes stand on the upper lid, sink into it as it flattens and grow back hanging as it comes down. The lower lashes keep their length through that, until the upper lid nearly meets the lower one, then sink while the hanging lashes grow in, so a shut eye shows only the hanging ones. Its focus outline goes 3px out from the drawing rather than its 44px cell, so it stays clear of the 4px rule under the running head. The favicon (`public/favicon.svg`) is the same world at 16px: a square of ink on the ground, inset 3 of 16, ink and ground swapping with `prefers-color-scheme`.

### Named Rules
**The Square Corner Rule.** No radius, anywhere. A shape that needs to stand out is a 2px square box.

**The Three Weights Rule.** Rules are 1px, 2px or 4px, always in ink. A rule's weight says its rank: 4px opens and closes the page, 2px bounds a thing you act on, 1px divides.

## Components

### Buttons
Square boxes in ink: a control looks the same in every state except what the state changes.
- **Filled (Começar / Ir para a questão N, Next question, Verificar, Ver a resposta-modelo):** ink fill, sheet text, 2px ink border, Archivo 700 at 1rem, padding 0 1.125rem, at least 2.75rem square, icon 1.25rem with a 0.625rem gap. Hover lifts to `text-hover`. Focus is a 2px ink outline 3px out.
- **Outline (Acertei / Errei, stepper arrows):** the same box with no fill and ink text; hover fills the wiped grey.
- **Disabled (both):** the border turns dashed and grey, no fill, grey text, no hover.
- **Text action (Recomeçar, Mostrar todas, Fechar, notice actions):** ink text underlined at 1.5px, Archivo 500, no box, still 2.75rem high. Unavailable: grey, no underline. Recomeçar is a text action everywhere.

### Questions
A ruled form.
- **Box:** a 2px ink square box on the sheet, padding 1rem 1.375rem 1.25rem.
- **Header:** "Questão N" (700) on the left and the hint or status (500) on the right, the hint by kind ("Escolha uma" / "Choose one", "Calcule" / "Work it out", "Responda com suas palavras" / "Answer in your own words"), over a 1px rule that runs the box's full inner width while the text keeps the box's padding. The page numbers questions in order.
- **States:** saving dashes the box and shows three small squares; not saved draws the box dotted at 3px with a "!"; right shows a tick; wrong shows a cross in the header, crosses out the chosen box and, once the answer is locked, ticks the right option's box or, on a numeric question, adds the right answer. No strikethrough, no hue. An answered question locks at full ink. There is no loading or load-failed form: a question shows the answer this device last showed, or opens with its hint ("Escolha uma") when there's none, and so does the page's HTML before its script runs.
- **Matching:** one box for several questions that share one list of options. The header reads "Questões 3–5" / "Questions 3–5", its items' range, which the page writes as it numbers them, with the hint "Associe" / "Match". Under the prompt, the options once, each a line with its letter ("a)", Archivo 600) and the option in body type, not a control. Then the items, one row each between 1px ink rules that run the box's inner width: the item's own question number (Archivo 600, 1rem, tabular), the item in body type, and a row of letter choices, each a 2.75rem cell with its letter beside a 1.125rem choice box drawn as in a single choice. Wide, the choices sit at the row's right edge and line up in columns down the rows; where the box is narrower than 30rem, as on the phone, they drop under the item's text, so option text appears only once and the row holds at 393px. One Verificar checks every open item. Each locked item carries its own mark: its right letter's box is ticked, and on a wrong item the chosen box is crossed out beside it, so a right item shows one tick and a wrong one a cross and a tick. The header never says right or wrong: while any item is saving, not saved, answered elsewhere or signed out it shows the state a single question shows, from its most urgent item (not saved or signed out, then saving, then answered elsewhere), with the box drawn to match; once every item is locked it says only "Respondidas" / "Answered"; while an item is open and none of those holds, it shows the hint. No count of right items, on screen or in print. Each row's mark is read out with its number ("Questão 4: Incorreta · Resposta certa: c)") and nowhere shown as text. Printed, every row shows its empty boxes, and locked rows their marks. An explanation, when the agent writes one, follows the rows and shows once the last item locks (see Explanation).
- **Actions:** below the prompt; on the phone they align right. Acertei and Errei stand alone with no label text.
- **Model answer:** a filled-button `summary`; opened, the answer sits under a 1px rule with a caption heading.
- **Explanation (single choice, numeric, matching):** drawn as an opened model answer, `--space-3` below what the lock shows: a 1px rule, the caption heading "Explicação" / "Explanation" in the artifact's main language, then the agent's rich content. It comes after everything the lock shows: in a single choice, after the options with the right one ticked on a wrong answer; in a numeric question, after the right-answer line on a wrong answer and after the locked field and its unit on a right one; in a matching, one for the whole set, right under the item rows, whose closing rule is its rule, with no `--space-3` and no second rule, since two rules 16px apart read as an empty row. The right-answer line keeps its place and stays the field's description; the explanation is never part of it. It shows only once the answer is locked (saved or answered elsewhere), right or wrong, wherever the answer came from, and a matching's only once its last item locks, so an item an agent adds to an answered set hides it again until that item locks too; before that, while saving, not saved or signed out, after Recomeçar, without JavaScript and in print the page shows nothing of it: no heading, no rule, no button. It never takes focus: the status still announces right or wrong, and the explanation is next in reading order.
- **Figures inside a question:** a figure, diagram or Stage in a model answer or an explanation is unnumbered: it keeps its caption, with no "Figura" label and no gap where the number would be, and one without a caption draws no caption line; screen readers hear no number. The figure and diagram series skip every revealed part, closed, open or hidden, on screen and in print, so opening a model answer or locking an answer never renumbers the figures after the question. A figure in the question's prompt keeps its number on its section's series.
- **Right answer (numeric):** only once a wrong answer is locked (saved or answered elsewhere), never before and never on a right one. Under a 1px rule, `--space-3` below the field: the tick sign (`--sign-tick` at `--sign-size`), "Resposta certa:" / "Right answer:" in caption 700, then the agent's value in body type with tabular figures, kept on one line. The value follows the page's convention: `,` as the separator on a pt-BR page and `.` on an English one, `−` for the minus, a fraction as written, `e` notation as "6,02 × 10²³" with superscript digits. An absolute tolerance reads "9,81 ± 0,01 m/s²", a relative one "9,81 m/s² ± 1 %", and none, or zero, shows nothing. It never shows a score or how far off the answer was. The field's `aria-describedby` names it.

### Inputs / Fields
- **Single choice:** each option is a row at least 2.75rem high: a letter ("a)", Archivo 600), a 1.125rem square box in a 2px ink stroke, then the option in body type. Hover wipes the row grey. The chosen box fills with an ink square inset 3px, and the chosen option is set at 600 (its math in the bold of STIX Two Math). Every option stays visible.
- **Open answer:** a textarea in a 2px ink square box on the sheet, body type, at least 7.5rem; focus adds a 2px ink outline 3px out. Locked, it loses its box and reads as text. Its label is caption size, 600.
- **Numeric answer:** the open answer's label over a one-line field: a 2px ink square box on the sheet, 2.75rem high, body type with tabular figures, padding 0 0.875rem. From 64rem it is `min(100%, 16rem)` wide; below 64rem it grows to fill its row, so it ends on the box's right edge with Verificar under it. The unit sits beside it in body type, `--inset` clear, on its baseline, and is the field's description; on the phone a unit too long to sit beside a 16rem field drops under it, and the field takes the whole row. The full text keyboard on every question, with no autocorrect, autocapitalization or spellcheck, so the keyboard never hints at the answer's sign or form. Input that isn't a number gets the browser's validation bubble with the page's message ("Escreva um número, como 2,5; −3/4 ou 6,02e23."; for `2,500`, "2,500 pode ser milhar ou decimal: escreva 2500 ou 2,5000."), and an empty field "Escreva um número primeiro.", and the question stays open with the text. Locked, the field loses its box and reads as text, as typed, a word space from its unit, so the two read as one quantity ("18,85 cm²").
- **Select (Library filter):** a 2px ink square box, 2.75rem high, never wider than the column.

### Navigation
- **Running head:** one height on every page, an artifact's, the Library's, the drafts page's and the 404's: 2.125rem (34px) to the foot of its 4px rule, one line of frame small text with `--inset` under it. Its links and the eye keep their 44px cells centred on that line, overhanging it above and onto the rule. On an artifact with the folded contents, it keeps that one line: where it is too narrow for the artifact's whole size, as at 320 px, the size breaks only after its " · " and shows its last part, the questions ("13 questões"), clipping the sections above the line, which the folded contents line right under the masthead gives; screen readers and print still have the whole size. The size then takes only that line's width, so the eye stays centred between it and the back link. Only where even the questions can't stand beside the back link and the eye, as with a large default font on a narrow phone, does the size wrap under them rather than push the page sideways. An artifact of one or two sections has no folded contents to give its sections, so its size is never clipped: where it doesn't fit, as at 320 px, it wraps whole under the back link and the eye. It stands at the same place on every page too: `--space-4` (1.5rem) below the top of the page on the phone and tablet (`width < 64rem`), `--space-5` (2.5rem) from 64rem.
- **Masthead:** the running head (back link with an arrow, the eye that toggles the theme centred between it and the artifact's size on the right) over a 4px rule; the ident row (subject, date line) over a 1px rule; then the title. The date line reads "Publicado em 14 out. 2026" / "Published 14 Oct 2026", and on a draft "**Rascunho** · criado em 14 out. 2026" / "**Draft** · created 14 Oct 2026", with only the status word in Frame strong (700). The date line is the one place a draft's page says it is a draft: the back link to the drafts page doesn't repeat it, and the status still shows in print, where the back link is hidden. Before it, the page's first focusable is "Pular para o texto", shown only on keyboard focus as a filled band across the running head, standing on its 4px rule.
- **A public artifact's page:** one page in two forms, the owner's and a visitor's, both in its HTML; the head script picks one before the first paint (`data-viewer`), so nothing moves once painted, and with no viewer the page shows the owner's form. The owner's form is the page as above, with nothing marking it public. A visitor's running head has no back link, since it leads only to a sign-in: its place stays empty, so the eye and the size keep theirs. Nor does a visitor see the way back in the contents sheet or the rail. Under the date line, on the ident row's last line and in the same frame text, one line in the artifact's main language says the answers stay on the page: "Suas respostas ficam só nesta página e somem quando você sai." / "Your answers stay on this page and are gone when you leave." It is plain ink with no label, box or grey, shows only on artifacts with questions, and doesn't print. A visitor sees no saving or sign-in notice and no link to any other page.
- **Contents rail:** a "Sumário" label over 1px-ruled rows, each a number column (2.125rem, 600) and a title; hover underlines the title. The current section is reversed (ink fill, sheet text, 700), filling exactly the space between its two rules. Under the last row, the way back (see below). Then: the position line ("Você parou na questão 5."), the full-width filled button and Recomeçar. They read from the answers this device last showed; with none, and in the page's HTML before its script runs, as a first visit ("5 questões.", "Começar pela questão 1", Recomeçar unavailable), always in ink.
- **Phone:** the folded contents line, the bar and the sheet (see Layout).
- **The way back:** the running head's back link, repeated inside the contents, where the owner reaches for it deep in an artifact, so it takes no room until asked for. It is the same link everywhere, the arrow and "Biblioteca" / "Library", or on a draft "Rascunhos" / "Drafts" to the drafts page, in Archivo 500 with a 44px cell. In the contents sheet it stands in the header, right of the heading and before Fechar, at Fechar's size (1rem), so on a phone it is a flick up to bring the bar back, Sumário, then the link. In the rail it is the line under the contents' last row, at the frame's small size, not between two rules, so it sits flush on the text edge, as Recomeçar does. It isn't at the end of the page. An artifact without contents has neither sheet nor rail contents, so it keeps only the running head's link, which is near at hand on a page that short. A visitor's form never shows it, and it doesn't print.
- **Library and drafts page:** a running head ("artifactory", the eye that toggles the theme centred between it and the link to the other list on the right, one line at the phone's width too) over a 4px rule, then the Display heading. Under it, what the owner is studying comes first, each part under a Label heading over a ruled list, the parts `--space-5` apart: "In progress", "To revisit", then every artifact under "All artifacts" ("All drafts" on the drafts page), with the subject filter, when the list has one, between that heading and the list (see below). No part is grouped by subject, numbered or dated by month.
  - **In progress:** one row per artifact whose latest attempt has answers and isn't finished, in the list's order, between 1px rules: the title (Headline size, 80% wide, 700) with the whole row as its hit area, the subject and date beneath, and the status on the right ("N of M answered", since the heading already says In progress). A word too long for the column wraps inside its row.
  - **To revisit:** one group per artifact whose latest attempt marked a question wrong, in the list's order. A group is the artifact's title as a plain heading, not a link (700, the Title size, 80% wide, in the artifact's language), inset as a row's text is and 0.5rem over its rows, and groups stand 1rem apart. The rows are the artifact page's "Para revisar" rows: "Question N" as the link to the question on the artifact page, then its section in the artifact's language, math read as on that page. The group's list is named by its title. No lead-in, count, score or prompt.
  - **Every artifact:** one line per artifact between 1px rules, at least 44px high, inset 0.5rem: the title (Title size, 80% wide, 700) with the whole line as its hit area, and on the right its status ("Finished", or "N of M" while in progress), its date and, on a public artifact, "Public", which drop under the title below 40rem. The subject isn't repeated on the line: the filter shows one subject at a time. Each " · " in that meta stays on the line of the item before it, as a notice's does. "Public" is only the word in Frame strong (700), as a draft's date line sets its status word: no box, fill or grey, and it prints. It is English on every line, a pt-BR artifact's included, as the rest of the Library's chrome is, and the drafts page never shows it, since a draft can't be public. A line shows a status only once its artifact has an attempt with answers; an artifact with no questions shows no status yet.
  - **The filter:** the subject select with the count of lines it shows ("18 artifacts"), under the "All artifacts" heading and `--space-3` above the list's first line, so In progress and To revisit stand first on the first screen. It shows only when the list holds more than one subject and seven rows or more: a 393 × 852 phone shows about six rows under the heading, so a shorter list is seen whole. On a page without the filter, a `?subject=` link shows every row. It narrows all three parts, and a part with nothing in the subject shown isn't there; the count beside it counts the list's lines only. Choosing a subject keeps the filter where it stood on the screen while In progress and To revisit above it shrink or grow, unless the page runs out first at its top or its foot; the browser's scroll anchoring doesn't hold it, so the filter's own script does. A subject is set in the language most of its artifacts have.
  - **Painting:** the statuses, In progress and To revisit paint with the list from what this device last loaded, and the load corrects them in place, so nothing moves once painted when the load agrees. When it differs, In progress and To revisit change once, and the list under them moves with them; In progress changes row by row, so a row the load leaves alone keeps its place and a link focused in it keeps focus. With nothing in progress or nothing to revisit, that part has no heading and takes no room. With nothing to list, one line says what the page lists and how an artifact gets there, with no parts.
- **The 404:** the page for an address with nothing at it, quiet: the Library's column, its running head holding only the way back ("Library" / "Biblioteca", to the Library) over the 4px rule, with no eye, then the Display heading "Page not found" / "Página não encontrada", and nothing under it. The heading is the page's last text, because this page neither preloads the frame's font nor holds its first paint, so the font often arrives after it: a line under a heading that wrapped in the fallback would move when Archivo swaps in. Its language is the first of English and Portuguese the browser asks for, set in the head before the first paint, and English without a script; the title follows it. Its styles are written into the page (the tokens and `page.css`), so a missing address is one response, and its only font is the frame's Latin face, the file the Library and every artifact have already fetched: no preload, and no body, math or code font. It follows the theme this device chose, as every page does, and answers with status 404 under the same `noindex` header as every path.

### Notes (signature)
Marginal notes as in a standard. On a wide desktop the note stands in the right column level with its paragraph, the uppercase "Nota" label run in. Narrower, a small 1px-boxed "NOTA" marker stays on the line with the paragraph's last word; open, it reverses and the note shows under the paragraph between two 1px rules that run the column, its text within the small measure (see The Measure Rule).

### Numbering (signature)
The page numbers everything, so an artifact never writes a number: sections (1), clauses (1.1), which a section's paragraphs, h3s and statements share in one series, equations on their own series ("(1)", right of the formula, on its baseline, with the formula centred on the column axis), figures and diagrams by section ("Figura 4.1", "Diagrama 4.1") or, before the first section, in one series of each kind with the number alone ("Figura 2"), a figure in a question's prompt there included, and questions in order. The frame writes the number of each section, clause, equation, figure, diagram and question into the markup, and CSS prints it without counting. Nothing inside a question's model answer or explanation is numbered: its equations stay off the series, and its figures and diagrams show their captions alone (see Questions), because a number on a figure the page hides would leave a gap in the series the owner sees. A proof is never numbered, nor are its paragraphs; an example's solution is part of the example's clause, so its paragraphs aren't numbered either, while its equations and figures keep their series. A citation (`Ref`) prints its statement's label and number, "Teorema 2.1", with no script: the number the frame wrote for the statement.

### Statements
Definitions, theorems, propositions, lemmas, corollaries and worked examples are clauses, not boxes. The number stands in the margin as a paragraph's does, and the label runs in at the start of the first line, upright whatever the body: the kind in Frame strong (700), the name in parentheses at 500, then a full stop, all at the frame size. The bodies of the claims (theorems, propositions, lemmas and corollaries) are italic; definitions and examples stay upright, with a definition's defined term in bold. Equations and code inside stay upright, and equations keep the page's series. A statement stands 1.375rem clear of the paragraphs around it, with no box, fill or rule, and, unless it is an example, doesn't break across a printed page. Its anchor is `#S-<id>`, uppercase so it can never equal a heading's slugged ID. It is a group named by its kind, number and name ("Teorema 2.1 (Valor médio)"); the margin number has empty alt text, so the number is read once. A citation is an ordinary link, its label and number joined by a no-break space.

A proof (`Proof`) right after the theorem, proposition, lemma or corollary it proves stands 0.875rem below it, as a paragraph follows another, and 1.375rem clear of what comes after. Only the build knows that a proof follows its own statement, and it marks that proof; every other proof, one right after a different statement included, stands 1.375rem clear on both sides. It has no number, and its body is upright. Its label runs in like a statement's: "Demonstração" / "Proof" in Frame strong (700), then a full stop. A proof that doesn't follow its statement at once says what it proves, " do Teorema 2.1" or " da Proposição 2.1" / " of Theorem 2.1" at 500, the Portuguese preposition agreeing with the label's gender, the label and number a link in the frame face, joined by a no-break space. A proof that opens with an equation or a list sets its label alone on its first line, and in print that label stays on the page of what it opens; the rest of a long proof breaks across pages as prose does. Its last line ends with the end square: 0.625rem of ink at the column's right edge, sitting on the line's baseline, drawn as a 5px border so forced colours and print keep it. After a closing list, the last item's last line carries it. After a closing equation it stands alone on the next line, at the right edge, since the equation's number holds the end of the formula's line. Screen readers hear it as "Fim da demonstração." / "End of proof.".

A worked example (a statement of kind `example`) shows its solution openly, never behind a reveal: an example teaches, a question tests. The solution starts a new paragraph inside the example's group, 0.875rem below the problem as a paragraph follows another, with its label run in like a statement's: "Solução" / "Solution" in Frame strong (700), then a full stop. A solution that opens with an equation, a list or a table sets its label alone on its first line. Equations, tables and figures sit in the column as anywhere else on the page and keep their series. An example may break across a printed page, since a worked solution can run long, but a label set alone stays on the page of what it opens.

### The end of the page
After a 4px rule and 4rem of space: "Para revisar" with the questions marked wrong as 1px-ruled links (number and section; a row is at least 2.75rem, and a section that wraps keeps 0.375rem clear of both rules; where a row is narrower than 15rem, which only a large default font makes, the section drops under the number, as a Library line drops its status under its title), Recomeçar, then "Suas tentativas": each attempt's date and its status ("esta tentativa", "concluída" or "não concluída"), newest first, 5 shown and the rest behind Mostrar todas,. No score anywhere. An artifact without questions has no end of the page. The Library and the drafts page show the same rows, grouped by artifact, near their top under "To revisit" (see Navigation).

### Stepper
Code, figures or boards that change by step. The controls sit above the stage: the counter (700) and the step's caption on the left, two outline arrow buttons (2.75rem square) on the right, in that order in the markup too, so the caption is read before the arrows; on the phone the caption drops under the counter, the counter on a tight 1.25 line and the caption, in the book face, wrapping at the caption leading (`--line-height-caption`, 1.4). Where the row is narrower than 15rem, which only a large default font makes (at 16px no row from 320 px up is under 17rem), the caption takes the row's whole line and both arrows sit under it, on the right, so the caption keeps at least 8.25rem beside the arrows and the row never runs past the column. The stage sits between 1px rules. Code lines outside the step turn grey (`text-muted`, GrayText in forced colours), and the step's line numbers are set in ink at 700, so the step still shows when a step's line is only a comment; a plain code block's `{…}` marks take the same look. A D2 stepper draws every board in one frame, the union of their boards, so a part keeps its place and size across steps and the stage keeps one height. A stepper with one code block per step shows one block at a time, each with its own language, numbers and `{…}` marks (a block without them in full ink), in one frame as tall as the tallest block: every block stretches to it, so its rules hold their place and nothing below moves. It never compares blocks: no insertion, deletion or diff marks. When motion is allowed, code lines change colour, a figure's parts cross-fade and a new board or code block fades in, over 0.2s, the block it replaces leaving at once so two texts never overlap. In print a stepper drops its controls and counter and prints every step: each board, whole and cut back to its own size, under "N." and its caption; each block of a block-per-step stepper the same way, whole on its page, with its own marks as on screen; one-block code in ink, with the steps listed under it as "N (lines 3–4): caption"; a figure whose parts all reach its last step once, at that step, with its captions listed under it, and a figure with a part that leaves before the end every step, each the drawing in its full frame with only that step's parts, whole on its page, under "N." and its caption, with no list under it.

### Stage
The block a custom build runs in: a figure in the figure's frame, numbered on the figures' series ("Figura 4.1") whether or not it has a drawing, standing clear like any block. Controls sit above the content, all the Stage's own, in the frame's type: the label (frame small, 700) over a row of square options, each the outline button's 2px box at least 2.75rem square with its name in Archivo 700, the chosen one filled with ink (native radios, so the arrow keys move the choice and focus draws the 2px outline 3px out). A Stage asking for two or more choices before the run, such as a start vertex and a search, holds several such rows, one under another in the order written, each its own labelled radio group, so the arrow keys move within a row only: each label sits `--space-1` over its own row and the groups stand `--space-3` apart, so a label never reads as the row above's. Then the Stepper's row: the counter (700) and the step's line on the left, the two outline arrows on the right, the line dropping under the counter on the phone. With typed input, the options' place holds a row of whole-number fields under the label: each field's name in Archivo 700 at frame size, `--space-2` from its box, the numeric answer's 2px ink box at 2.75rem high in body type with tabular figures set right, as wide as its longest bound and one digit more, `--space-3` between fields; then the filled Começar / Start button. A text field (`kind: "text"`) is the same box set in the code face, Recursive in mono mode, at frame size (1rem) rather than code's 0.82em, since a phone zooms the page into a focused field set under 16px; builds read it symbol by symbol, so 0 and O, l and 1 must differ, and each symbol is 1ch wide. It is set left, as wide as its most symbols and one more, so text refused for being too long still shows whole, and a field wider than its line, as a long one is on a 393px phone, sits alone on the line at the line's full width. It has no length limit of its own: pasted text stays whole, for the page to refuse. The fields open with the first example's values, and the content as written is that example's result. A number that isn't whole or is out of bounds is refused: its field's box turns dashed (the Shape, Not Hue Rule's "not settled"), the step's line says what to type, from which bounds, the field takes focus back and its description names the reason. Text that breaks its field's rule, a symbol outside the alphabet or a length past its bounds, counted in code points after NFC, is refused the same way, in the same dashed box: the line states the field's whole rule, never the symbol that broke it ("Digite até 12 símbolos, só a e b, para w.", "Type 2 to 40 characters for t."), and the text stays as typed, whole. Before a choice the line holds the prompt and the counter is hidden; with several rows no option opens chosen, and the line keeps the prompt until every row has a choice, when the run starts, and any later change to any row runs again from step 1. The drawing sits on a stage between 1px rules, and a table straight under it shares its lower rule. A Stage that opts in with `beside`, which its builder sets sparingly, only where a step's marks and its rows must be seen together, and whose content is a drawing and only tables, sets the tables beside the drawing on a wide screen (`width >= 64rem`, where the step's line stops dropping under the counter) when both fit at their own widths inside the text column, never past it: the drawing at its own width on the text edge, `--space-4` clear, the tables filling the rest to the column's right edge, the drawing's rules and the table's top rule on one line, and a table that grows hanging down beside the drawing while the drawing and controls stay put. Without `beside`, below 64rem, in print, and where they don't fit, the tables sit under the drawing and share its lower rule; `beside` without a drawing fails the build. A step whose cells come out wider than their room, as `body` or typed input can make them, sets the tables under the drawing for that step, the drawing taking the column's width. Code is never a drawing: a Stage with a code block, or with prose among its tables, keeps one column, since code needs the column's width and prose its measure. A drawn part named like an option chooses it on click, in its own row when there are several (option names are unique across a Stage's rows), leaving the other rows' choices as they are, through a transparent hit area of at least 44px at the drawing's smallest scale, for the pointer only: the options stay the one way in for the keyboard and screen readers. On a device that can hover, the part under the pointer takes the wiped grey where it is drawn in the ground (its `-surface` fills), as an option's box does; never in forced colours, where the system's colours stand, and never on the reversed part, which is already filled. A coloured part under the pointer wipes its hatching's ground and its plate grey and keeps the hatching's lines, so its colour still shows. Each step is announced as "Passo N de M. …". A refusal (a typed field, more than 200 steps, a build that fails or throws on the input typed) takes the step's line, with the content back as written. With several rows a refused run asks for "outras opções" ("Escolha outras opções."), where one row asks for "outra opção". In a Stage with a text field a refused run speaks of its input, not numbers: "Não foi possível montar os passos para esta entrada. Tente outra entrada.", where a number-only Stage says "esses números" and "Tente outros números.". Without JavaScript, and in print even mid-run, the Stage shows the content as written and no controls. With typed input the content as written is the first example's result, so the controls' place holds one line naming that example: the input's label in the legend's type (frame small, 700), then, `--space-2` on, each field's name and value in the fields' order at 500, a number with tabular figures and a text bare in inline code, with no quotation marks, the empty word as ε ("Calcular mdc(a, b) a = 48, b = 18", "Aceita w? w = `aabba`"), `--space-2` above the content. The label is the builder's own, so the line needs no wording of its own in either language. With `choose`, one row or several, the content as written is the starting state, no option, so nothing is named.

The marks, the same on drawings, tables and code, each a change of form, not only of colour:
- **`strong`** (settled or just changed): a drawn line at 4, labels, cells and code lines at 600, a code line's number in ink.
- **`dashed`** (provisional): a drawn line dashed 6 4, a cell or code line in a 2px dashed box inside its edges (the Shape, Not Hue Rule).
- **`muted`** (no longer available, such as a branch not taken): the one grey, never a fade (the One Grey Rule); a code line greys whole, its tokens and number included.
- **`reversed`** (the one current thing): an ink fill with ground text at 600, like the current contents row; a drawn shape fills with ink and its label turns to the ground; the running code line is a bar of ink, its tokens and number in the ground, the full width of the code block and, where a long line scrolls sideways, of everything the block scrolls through, so scrolling never leaves the bar behind.
A Stage holds at most one code block, highlighted and numbered as anywhere else; each of its lines is a row as wide as the longest, the block's inset moved into the rows so a mark reaches the block's edges. Only the line marked `reversed` is announced, as "Passo N de M. Linha L. …".
A step's `body` rewrites the rows of the Stage's one table, so a teste de mesa grows a row per pass: each row it adds is a copy of the last row as written, keeping its alignment, type, figures and 1px rules, so a new row reads as one of the table's own and takes the marks like any other. No row is marked for being new; the build marks what the step just wrote, `strong` as anywhere. The rows as written stay in the table, hidden on screen, so print and the page without JavaScript show them, and a step back shows only the rows that step had.
In a drawing each mark acts on the colour classes, on the part and inside it: `strong` and `dashed` on shapes with a `stroke-` class (`strong` sets labels at 700 too), `muted` and `reversed` on what paints in `-text`, `-accent` or, for `reversed`, `-surface`, and on labels with no fill of their own. A part drawn another way, such as a `fill-muted` vertex, stays as drawn, and the check fails a mark on a part it can't change. A swatch takes all four (the Swatch Rule): on a coloured part `strong` sets the outline at 4 and the label at 700; `dashed` dashes the outline; `muted` turns the hatching, the outline and the label the one grey; `reversed` fills the area with ink over the hatching and turns the plate to ink under a label in the ground, so the colour still reads by its name. A swatch drawn without an outline takes the mark's own, 4 for `strong`, 2 dashed for `dashed`. A pattern's lines take the drawing's tokens, not the part's, so a Stage drawing holds each hatching again grey, wiped and both, and a marked or hovered part takes the one for its state. In forced colours a coloured part's plate and label follow its mark like the rest of the drawing, so `reversed` stays filled and `muted` grey. A step can colour parts too, with `colours`, so a colouring algorithm is stepped through: a part a step gives swatch N reads exactly as one written with it, its areas hatched with N (the outline-less ones taking a mark's outline as a swatch does), its label naming colour N on its plate, and every mark reads on it; `null` returns it to the ground and hides its label and plate. A part a step colours holds a label, empty while it's uncoloured as written, and an empty label draws no plate until a step colours it. Its plates are sized for the longest name the Stage's `colours` gives, so a name a step writes never overflows the plate drawn for the labels as written. When motion is allowed, a part's hatching cross-fades into the next over 0.2s, the new one fading in over the old, since one pattern fill can't transition into another; the label's name changes at once, as a cell's text does. The marks exist only on screen: print shows the content as written from the stylesheet alone, whether or not the browser fires `beforeprint`, and a cell whose text a step changed keeps its written text beside the step's for print, as does a label whose name a step changed, and a part a step colours prints with its colour as written.
In forced colours the drawing, the marked cells and the marked code lines paint with the system's CanvasText, Canvas and GrayText, so `reversed` stays filled and `muted` stays grey. A code block in a Stage prints as written, with no marks and wrapping as any code block does. When motion is allowed, marks change over 0.2s.

### State notices
A sticky band at the top: the wiped grey, a 2px ink rule on the bottom edge, centred Archivo 500 at the small frame size, actions as text actions. Hidden in print. The artifact page and the Library show the same band, each with its own notices. The " · " between a notice's text and its action sits evenly between them, `--space-2` clear on each side, kept on the line of the text before it, and clear of the action's 44 px box and ring. Where a line can't hold an action and the " · " after it, the action's label wraps inside its box and leaves the " · " room beside it, so the band never runs past the screen. When the page's script fails before the answers can load (it threw, or it never arrived), the band says "Esta página não pôde começar · Recarregar" instead of the page loading for ever. The signed-out notice's action reloads the page ("Sessão encerrada · Recarregue para entrar"), except on a public artifact's page, which no sign-in guards: there it is a link to the Library, "Sessão encerrada · Entrar pela Biblioteca" / "Signed out · Sign in from the Library", set as the other notice actions are.

The artifact page shows the answers this device last showed, as the Library shows the statuses it last loaded: the questions, the rail, the bar, the end of the page and the attempts paint from them, and the first load only checks them against the server. When the server agrees, nothing changes; when it differs, the page changes once to the server's answers, with no notice. When the check fails, the page stays as it is and usable, and the band says "Não foi possível conferir suas respostas · Tentar de novo" ("Couldn't check your answers · Try again"). Signing out forgets the device's answers.

### Code, math and figures
- **Code block:** sheet fill, a 1px ink rule above and below, padding 1rem by the inset, Recursive in mono mode, grey line numbers in a 2.4em gutter. No syntax colour: only comments go grey. A fence that marks lines with `{…}` keeps them in ink, their numbers at 700, and greys every other line, comments and numbers included, as a Stepper's step does, on screen, in print and in forced colours; the highlight is visual only, so the prose names the lines.
- **Inline code:** the wiped grey, 0.08em by 0.3em padding.
- **Table:** data with short cells, never rows of sentences. It runs the column's full width between 1px ink rules, with a 1px ink rule between rows and under the header, and the text inset by `--inset` from both ends of every cell. The header is Archivo 700 at the frame size, starting at the cell's start and sitting on its bottom; cells are copy at the caption line height, aligned on their first baseline so a row reads across, with tabular numbers. A column the Markdown marks `---:` aligns right. No fills, no vertical rules, no striped rows. A table too wide for the column scrolls sideways inside its rules, in a group named "Table" or "Tabela" in the artifact's main language, so Tab reaches it and the arrow keys scroll it; a table that fits looks the same as one that never could scroll. In print it doesn't scroll: a wide table runs past the column.
- **Math:** MathML from Temml in STIX Two Math; display equations at 1.1em.
- **Figures and diagrams:** the drawing centred on a stage between 1px rules, the caption under it in Archivo with its number at 700, set from the text edge within the small measure (see The Measure Rule). Hand-written SVG is painted only with the `fill-*` and `stroke-*` classes in `figure-colours.css`; its labels are Archivo, except code, identifiers and instructions, which `font-code` (in the same file) sets in the code face, Recursive in mono mode as code blocks are, at the drawing's weight, so a Stage's `strong` mark still sets them at 700. A colouring fills its areas with the `fill-swatch-*` hatchings (the Swatch Rule): `InlineSvg` gives each Figure or Stage drawing that uses them its own six patterns (`swatches.ts`), with IDs no other drawing on the page repeats, and drawings without them stay as written. Each coloured part names its colour in a label, `<text data-swatch="N">` in the part's `<g>`, written at the area's centre or the edge's midpoint: `figure-colours.css` sets it at 15 units, 500, centred on its `x` and `y` (`text-anchor: middle`, `dominant-baseline: central`) whatever the file says, and `InlineSvg` draws a `fill-surface` square under it, centred on the same point (18 or 24 units, by the drawing's longest label), so the plate takes the theme and print with the ground and, in forced colours, Canvas under a CanvasText label. An edge keeps its line as drawn and the plate breaks it at the midpoint. A Figure or a Stage names its colours with `colours` (one or two characters, at most six; the numerals 1 to 6 without it), and its build fails, as `Figure: …` or `Stage: …` beside the Stage's other rules, on a label whose text isn't its colour's name, a `<g>` with a swatch and no label or another colour's, a label without `x` and `y`, and a swatch past the names. No legend: the prose names the colours once and `alt` names each part's. A Stepper draws no swatches and fails the build on one.
- **Sideways scrolling:** a code block, display equation, figure stage, stepper stage or table too wide for the column scrolls sideways, and draws a 2px ink rule on its right edge while more of it lies past that edge; scrolled to the end, or with nothing to scroll, the rule is gone. It is a border image tied to a scroll timeline in `rich-content.css`, so the 1px rules keep square corners and the layout never moves. A table's scroller has no border of its own, so the table keeps the column's full width and the rule is drawn over its last 2px. Browsers without scroll-driven animations, and forced colours, show no rule.
- **D2:** `d2-tokens.ts` maps D2's theme colours to the tokens and paints code labels in ink with grey comments, and `d2-board.ts` joins shape outlines and connections square and caps connections square (`InlineSvg` strips every `rx`/`ry`). D2 rounds a connection's bends, and `d2-board.ts` redraws each as a square corner, so a connection bends as a rule would; a curve D2 draws as a curve stays one. Labels are Archivo at the frame's 88% width (`diagram-fonts.ts`, static TTF instances because D2 measures and embeds TTF): D2's regular is set at 500 and its semibold at 700, so the frame is never 400. Mono labels are D2's own monospace, because D2 takes no mono font.

### Motion
Small and optional. The phone bar slides 0.24s on `cubic-bezier(0.16, 1, 0.3, 1)`, stepper steps cross-fade over 0.2s, a Stage's marks change over 0.2s and a part's hatching cross-fades into the colour a step gives it over 0.2s, all only under `prefers-reduced-motion: no-preference`. Everything else changes state at once, except the eye.

The eye in the running head is the one place with ambient motion and the one place the lid eases, all of it only under `prefers-reduced-motion: no-preference`:

- **Blinking and peeking.** Open, it blinks every 2.5 to 7.5s at random: it shuts in about 0.12s, holds 0.03s and is open again about 0.39s after it began. Shut, it peeks every 6 to 14s, opening about two-thirds of the way in about 0.22s and holding 0.7s with its pupil still following. Each holds from when the lid arrives, within 5% of its pose, so a blink always closes before it reopens. A blink or a peek never moves the lift, so the eye stays on the running head's line.
- **Following.** The pupil looks toward the last pointer position anywhere on the page, or the last tap on a phone, all the way at 160px from the eye. A touch that scrolls or drags isn't a tap, so scrolling a phone doesn't move the look.
- **Hover**, on a device that hovers, widens an open eye and shrinks its pupil, or opens a shut eye a crack. While the eye is hovered it doesn't blink or peek: one that falls due waits for the next interval. After a press, hover waits until the pointer leaves, so a press always goes all the way.
- **Easing: one beat.** Every value of the pose (lid, lift, pupil size and the look) moves as a critically damped spring with one time constant, the beat, 50ms: from rest it eases in and out and arrives within 5% in about 0.24s without overshooting, and an upper lid that a press mid-blink would carry past the lower one stops on it. Only a blink's closing runs at half a beat. A spring keeps its speed when its target changes, so a movement interrupted midway (a press during a blink, a hover during a peek, the pointer moving on) bends into the next one rather than jumping or restarting. A press moves the lid and the lift to the other pose in that same beat while the page's colours change at once.
- **Frame work.** None while the eye is scrolled out of view or the tab is hidden, and none while it's at rest between blinks.

Under `prefers-reduced-motion: reduce` the eye rests with its pupil centred and changes pose at once.

## Do's and Don'ts

### Do:
- **Do** take every colour, size, space and rule from `tokens.css` custom properties, and check both themes and print.
- **Do** carry every state in a line form or a drawn sign (dashed, dotted with "!", filled square, tick, cross).
- **Do** set the frame in Archivo at 500 to 800, condensed by the `--font-stretch-*` tokens, and the copy in STIX Two Text.
- **Do** inset text between two rules by `--inset` (0.625rem) and set boxes flush on the rule's edge.
- **Do** run every rule in the column from the text edge to the column's right edge, except a Stage that opts in with `beside` to set its drawing and tables side by side, used sparingly (the Text Edge Rule).
- **Do** give every interactive cell at least `--target` (2.75rem) and a 2px ink focus outline.
- **Do** let the page number sections, clauses, equations and figures; never write a number into content.
- **Do** draw icons as inline SVG strokes at 2 with square caps, in `currentColor`.
- **Do** write labels in both languages (`data-lang="en"` and `data-lang="pt"`), following the artifact's main language. `page.css` hides the half that doesn't match, so a component adds no rule of its own.

### Don't:
- **Don't** add a hue, including purple, pink or magenta, for any reason.
- **Don't** show a count or tally of right and wrong answers, or a score, anywhere: rail, history, end of the page or Library. The Library may say how many are answered.
- **Don't** add shadows, gradients or a radius of any size.
- **Don't** fill a container. Fill is for the filled button, the reversed current row, the chosen box, an open note marker, and the wiped grey of the notice band, inline code and hover.
- **Don't** stack fades or use a second grey for unavailable.
- **Don't** set prose, prompts, options or typed answers in Archivo, or set Archivo at 400.
- **Don't** mark the current section with a coloured left border; reverse its row.
- **Don't** use text glyphs (✓, ✗, !) or icon fonts for states.
- **Don't** add label text where the controls speak for themselves.
- **Don't** put a small label above a heading. The uppercase label heads a ruled list or runs into a note; it is never a kicker.
