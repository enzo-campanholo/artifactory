# 10: One reader of rendered HTML for build-time passes

Status: resolved
Blocked by: None

Source: [the 2026-12-14 survey](../spec.md), deepening candidate 4 (Worth exploring), reopened now that the math-font pass (`src/math-font.ts`, [performance ticket 02](../../performance-pass/issues/02-cut-the-math-font-to-the-site-s-formulas.md)) just landed and added another hand-written regex HTML reader. This ticket is the design conversation for the owner to pick an option. Once they have, this ticket gets its checklist and moves to `ready-for-agent`.

## Inventory of regex HTML readers

Read at `88c57f3`. The spec named seven build-time/script readers; reading the codebase turns up `src/math-font.ts` (new since the survey), plus several more HTML readers (`component-rules.ts`, `plain-text.ts`, `ArtifactFrame.astro`, `build-id.ts`, `html-validate.ts`, and MDX slot-HTML readers inside design-system components).

**Two kinds of failure matter when checking "silent":**
1. **Silent in `astro build` (caught only when `vitest` runs `tests/check`):** a global Astro upgrade changes output shape, `astro build` finishes green with wrong output, and only seam-1 fixture tests fail — *when* `vitest` runs (if an artifact-only change skips `vitest`, or an edge case isn't in a fixture, it ships).
2. **Silent even through full `pnpm check` (marked **SILENT** below):** no test in any seam asserts the behaviour, or a valid HTML construct (`xmlns:xlink`, single quotes, entities, `>` in attributes) silently misses on a real page while `pnpm check` exits 0.

### Core readers (rendered pages & ArtifactFrame passes)

| Reader & lines | What it reads (and writes) | Quoting, order & HTML assumptions | Breakage if Astro output changes (order / quoting / entities / self-closing / whitespace) | Coverage today & silent-failure risk |
| --- | --- | --- | --- | --- |
| `design-system/src/html-tags.ts:21-22,30-57,64-72` + `html-attributes.ts:7-9` (callers: `page-numbers.ts:17,54,113`, `statements.ts:162`) | Streams open/close tags with nesting `depth` and `>` offset (`end`), skips `<!--...-->` and lowercase `<script>`/`<style>`. `attributeValue` reads named double-quoted attributes; `withInserted` splices `data-number` / `data-follows-statement` / proof opening links. | **Quoting:** `attributeValue` (`:52`) requires `\s${name}="([^"]*)"` (double quotes only, no spaces around `=`, drops boolean/empty-string attributes — note Astro 7 already emits valueless boolean attributes for `""` props). **Order:** order-independent. **Entities:** `unescapedAttribute` decodes only `&quot;` and `&amp;`. **Self-closing:** `attributes.endsWith("/")` (`:43`); inserting at `end` (`:42`) on a self-closing tag would write after `/`. **Whitespace:** `page-numbers.ts:61` splits `class` on single `" "`. | Single/unquoted attributes or spaces around `=` break `attributeValue`: sections (`h2`/`p`/`h3`) still number, but statements, equations, figures, diagrams, `.question-revealed` suppression and question numbers all lose their `data-number` or attributes. Uppercase `<SCRIPT>`/`<STYLE>` isn't skipped. | Seam 1 (`valid-artifacts.test.ts:2875-2932`, `:2962`, `:3106-3369`; `artifact-failures.test.ts:593-629`) catches a global quoting change when `vitest` runs. **Silent in `astro build`:** `page-numbers.ts` emits unnumbered equations/figures/questions with exit 0; if `statementsAndProofs` also misses `data-statement-id`, `statementsOnPage` returns `[]` and skips all statement checks. |
| `design-system/src/question-markers.ts:21-22,33-43,67-83,109-111` (**SHIPS TO CLIENT** — see below) | `questionStartTags` (`:21-22`) reads `id`, `data-question-id`, `data-question-kind`, optional `data-question-key` during SSR (`artifact-outline.ts:42`). `jsonInBlock` (`:67-71`) reads `<script type="application/json" id="…">` in `built-output.ts:138` and `library-questions.ts:17`. | **`questionStartTags` — Order (CRITICAL):** requires `id`, `data-question-id`, `data-question-kind`, optional `data-question-key` *first* on the tag, in exact order, single whitespace, nothing between them (`Question.astro:67` and `Matching.astro:100` must spread `questionAttributes()` first; adding a scoped `<style>` so Astro injects `data-astro-cid-*` first breaks it). **Quoting:** double quotes only. **Entities:** `&quot;`/`&amp;` only (`&#39;`/`&lt;` in JSON key fails or corrupts). **No comment/script skipping.** `jsonInBlock` hardcodes exact `<script type="application/json" id="…">`, emitted by `jsonBlock` via `set:html`. | Any prop before `{...ownAttributes}`, scoped CSS `data-astro-cid-*`, reordered spread, or single/unquoted attrs causes `readQuestions` to return `[]`. Worse: because `data-question-key` is optional (`:22`), anything between `kind` and `key` (or single-quoted `key`) **silently downgrades an auto-checked question to an open question** (`:29`). `jsonInBlock` failure is **loud** (`parsedBlock` throws at `:90`). | Global failure caught by `library-and-question-manifest.test.ts:454,1008` and `valid-artifacts.test.ts:2962`. **Silent in `astro build`:** emits empty `artifact-questions` block and `{ questions: [] }` in `question-manifest.json`, passes `questionIdFailures` and `html-validate`, leaving questions permanently inert/unanswerable in production. |
| `design-system/src/artifact-outline.ts:22-23,29,33,35` + `ArtifactFrame.astro:48` + `plain-text.ts:6,9,11-17,35-59` | `sectionStart` (`:22`) finds `<h2>` headings matching Astro's `headings`, strips `<a>` (`:23`), runs `plainText()` (`:35`) for `aria-label` when `<math` is present, and slices HTML between `<h2>`s to place questions in sections. `ArtifactFrame.astro:48` (`firstSection`) splits lede from body for `.artifact-fold`. | `sectionStart` & `firstSection`: double-quoted `id="..."` only; `[^>]*` breaks on `>` inside an earlier attribute; no comment/script skipping; `id` not entity-decoded; `firstSection` doesn't check against `headings` (matches any `<h2 id="…">`). `plain-text.ts`: mini-DOM regex (`:9`), only 4 void elements (`:6`), **does not skip comments** (`<!--` falls into `[^<]+` text!), decodes only 5 named entities (`amp`, `lt`, `gt`, `quot`, `apos` — **no `&nbsp;`**, though `rsa-from-scratch` has 7 `&nbsp;`). | Single/unquoted `id` or `>` in an attribute drops sections from contents and leaves questions sectionless. `firstSection` failing puts the whole article in `lede` and moves `.artifact-fold` to the bottom. `plain-text.ts` leaks HTML comments or unknown named entities verbatim into `aria-label`. | `sectionStart` caught globally by `library-and-question-manifest.test.ts:454,852-868`. **`ArtifactFrame.astro:48` (`firstSection`) is SILENT:** zero tests assert where `.artifact-fold` sits. **`plain-text.ts` is SILENT:** zero tests assert `aria-label` on `.artifact-section-link`. `link` stripping (`:23`) has no fixture with an `<a>` inside an `<h2>` (would only fail `html-validate` on an artifact that actually puts one there). |
| `design-system/src/statements.ts:98,127-130,151-206,230-281` (+ `Proof.astro:49`) | `withRunInLabel` (`:98`) injects label into first `<p>`. `statementsAndProofs` (`:151-206`) scans via `html-tags.ts` for statements, proofs and `data-number`. `numberSlot` (`:129-130`), `citation` (`:127`) and `unresolvedCitation` (`:128`) rewrite/check statement numbers and `<Ref>` links. `Proof.astro:49` inserts end square into closing `</p>`/`</li>`/`</ul>`/`</ol>`. | `numberSlot`, `citation`, `unresolvedCitation` hardcode **exact attribute order and double quotes** (safe today only because `statementParts`/`citationMarkup` emit them via `set:html`). `withRunInLabel` uses `[^>]*`. `statementsAndProofs` inherits `html-tags.ts`'s double-quote-only `attributeValue`; also called **twice** on full `page.html` in `statement-failures.ts:37,63`. | If `Statement.astro:80` or `Proof.astro:56` quoting changes, `html-tags.ts` misses `data-statement-id`/`data-proof-of`: every `<Ref>` becomes unresolved (loud `citation-target` failure if cited), **but an uncited/unproved statement silently vanishes from `statementsOnPage`**, skipping ID, section and solution checks in `astro build`. | Global failures caught by `valid-artifacts.test.ts:3081-3370` and `artifact-failures.test.ts:593-629`. Silent in `astro build` on uncited statements if `attributeValue` misses. |
| `src/built-output.ts:115,123-126,145-158` (callers: `internal-links.ts:13-15,51-54`, `library-questions.ts:22-26`) | `tagsIn` extracts a `Map<string, string>` of attributes for every start tag on every built page: finds artifact pages (`data-artifact-id`, `data-content-hash`), collects `id` targets, checks `href`/`src` links, and matches Library rows (`data-artifact-id`). | `startTag` (`:145`): lowercase tag start `[a-z]`, attribute names `[\w-]+` only (**rejects colons like `xmlns:xlink` or `xlink:href`**), double-quoted values only (single or unquoted causes the **whole start tag to fail to match**). **Does not skip `<!--…-->`, `<script>`, or `<style>`.** `attributes` (`:153`) drops boolean attributes and inlines its own `&quot;`/`&amp;` decode. | **ALREADY FAILING SILENTLY TODAY:** verified on `rsa-from-scratch/index.html` at `88c57f3`, `startTag` drops all 6 D2 `<svg … xmlns:xlink="…">` root tags because of `:`. Any tag with single quotes, unquoted attrs, or `:` silently loses all its `id`/`href`/`src` attributes. If `<html>` ever triggers a miss, `site.artifacts` becomes `[]` and **every artifact build check is skipped with exit 0**. | **SILENT** for single-quoted/unquoted links, `xlink:href` / colon-attr tags, or tags inside comments/`<script>` — passes full `pnpm check`. Global `<html>` failure caught by `library-and-question-manifest.test.ts:1008` when `vitest` runs (silent in `astro build` alone). |
| `src/first-paint.ts:10-11,16,19-28` | Moves `<script type="module" …>…</script>` after `</head>` to right before `</head>` and inserts `blocking="render"`. | `moduleScript` (`:10`) hardcodes `type="module"` as the **first** attribute, single space, double quotes, lowercase, `[^>]*`, and literal string `.replace('<script type="module"', …)` (`:26`). `indexOf("</head>")` (`:16`) is case-sensitive and doesn't skip comments/scripts. | **LOUD by design:** `anyModuleScript` (`:11,22-24`) and `scripts.length === 0` (`:20`) fail the build as `first-paint` if Astro reorders or re-quotes module scripts. Only silent edge case: a commented-out `<script type="module">` in `<body>` would be hoisted into `<head>` and become live, or `</head>` in a head comment would split early. | Caught loudly in `astro build` (`first-paint`) and by `valid-artifacts.test.ts:3379`. |
| `src/math-font.ts:16-18,21,23-30,73-97,121-128` | `pageHasMath` (`:73-75`) checks `html.includes("<math")` or `\u003cmath` (for JSON blocks in Library/drafts). `collectFormulaCharacters` (`:77-97`) extracts `<math>…</math>`, strips tags with `/<[^>]*>/g`, decodes entities, and scans `<mi>` without `mathvariant="normal"` for `math-auto` italic counterparts. | `mathBlock` (`:16`) and `pageHasMath` don't skip comments/`<script>`/`<style>` (note: matching `\u003cmath` inside `<script id="library-questions">` is intentional!). `miElement` (`:17`) and `/<[^>]*>/g` (`:81,89`) break on `>` inside attributes. `normalVariant` (`:18`) handles double/single/unquoted/case-insensitive. **`decodeEntities` (`:121-128`) double-decodes** (hex -> decimal -> named in 3 sequential `.replace()` calls: `&#38;lt;` -> `<`) and knows only 6 named entities (`amp`, `lt`, `gt`, `quot`, `apos`, `nbsp`). | Missing a glyph (unknown named entity, `>` inside an `<mi>` attribute, nested `<math>` inside `<annotation-xml>`) drops that code point from the site cut. False `<math` in a comment on a plain page injects math-site CSS into that plain page. | **SILENT** for any missed character not explicitly listed in `valid-artifacts.test.ts:2101-2107`: the page silently downloads the 124 KB core or 403 KB full fallback at runtime and passes `pnpm check`. |
| `scripts/look.ts:196` & `scripts/verify-browser.ts:54-62` | Both read `lang` from `<html>`. `verify-browser.ts:57-62` also scans `<script>` start tags for `type="module"`, `blocking="render"`, and `src`. | Both accept `"` or `'` and any attribute order, but break on unquoted `lang=en` / `type=module`, spaces around `=`, `>` in an earlier attribute, or leading comments; no entity decoding on `src`. | On mismatch, `verify-browser.ts` exits 2 **loudly** (`:55-56,75`). **`scripts/look.ts:196` falls back to `""` (`?? ""`)** and runs Chromium with an empty `Accept-Language`, exiting 0. | `verify-browser.ts` missing-module refusal is tested in `tests/check/browser-verification.test.ts:71-82`; full browser tests only run under `ARTIFACTORY_BROWSER_ACCEPTANCE=1`. **`scripts/look.ts:196` is SILENT** even under `ARTIFACTORY_BROWSER_ACCEPTANCE=1`. |

### Additional build-time readers not listed in the spec

| Reader & lines | What it reads | Assumptions | Coverage & silent-failure risk |
| --- | --- | --- | --- |
| `design-system/src/component-rules.ts:70-82` (`componentsOnPage`) | Reads `<template data-component-rule="…" data-message="…">` markers and `[data-component="…"]` in page order (`src/component-rule-failures.ts`, `html-validate.ts:110`, `custom-build-runs.ts:57`). | Restates Astro's quoting rule in its comment (`:68`). Hardcodes **exact attribute order** on `<template>` (emitted via `set:html` at `:52`); double quotes only on `data-component`; `[^>"]` breaks on `>` inside single quotes; no comment/script skipping; `&quot;`/`&amp;` only. | Caught globally by `tests/check/component-rules.test.ts` when `vitest` runs. **Silent in `astro build`:** if the `<template>` branch fails to match, broken components pass `astro build` and `html-validate` with broken `<template>` markers left in `dist/`. |
| `src/build-id.ts:8` (`unstampedBuildId`) | Stamps UUID into `LibraryLayout.astro:79`'s `<html lang="en" data-build-id="">` via `stampPages`. | Requires literal `=""` on `<html>` (works only because `data-build-id=""` is static HTML; if ever dynamic `={""}`, Astro 7 strips `=""`!), no `>` before `data-build-id`. | Caught by `library-and-question-manifest.test.ts:502-513`. **Silent in `astro build`:** `stampPages` (`src/stamp-pages.ts:14-15`) silently no-ops when the placeholder doesn't match, shipping empty `data-build-id=""` while the Worker gets a UUID. |
| `scripts/check/steps/html-validate.ts:38-40` | `artifactPage` (`/<html\b[^>]*\sdata-artifact-id=/`) routes errors to MDX vs `dist/`; `buildIdAttribute` normalizes UUID for page cache digest. | No `>` before `data-artifact-id`; double-quoted UUID on `data-build-id`. | `artifactPage` tested by `artifact-checks.test.ts:1273`. `buildIdAttribute` failure is **SILENT** (busts cache on every run; no wrong output). |
| Component slot-HTML readers: `split-at-rule.ts:2`, `list-items.ts:2,4,5,12`, `single-choice.ts:15-16`, `matching.ts:11,60-61`, `stepper.ts:74-77,108,111`, `Stage.astro:655` | Read Satteri-rendered MDX slot HTML inside components (`<hr>`, `<ol>`/`<ul>`/`<li>`/`<p>`, `<pre>` with `data-marks`, `<span class="line…" data-line="N">`). | **`stepper.ts:77`** hardcodes exact order `<span class="line…" data-line="(\d+)"` and double quotes (fails loudly as `brokenRule` if Shiki/Satteri reorders attrs). `list-items.ts:5` rejects `<p>` with attributes; `optionsList` (`:2`) is greedy across `<ol>…</ol>`. | Covered by `library-and-question-manifest.test.ts:543-739`, `valid-artifacts.test.ts:2248-2327`, `component-rules.test.ts:490-698`. Tightly coupled to Satteri's fragment markup rather than Astro's component attributes (except `stepper.ts:77`, which is easy to unify). |

*Out of scope (not Astro HTML):* SVG/D2 XML processors (`inline-svg.ts`, `InlineSvg.astro`, `swatches.ts`, `stepper.ts:23-72`, `d2-board.ts`, `d2-tokens.ts`, `diagram-fonts.ts`, `content-only.ts:227`), `scripts/probe.ts:178` (scans raw response text for `/_astro/…` URLs), and MDX/Astro source locators (`src/source-locator.ts`, `scripts/check/import-graph.ts`).

### Client-shipping check

**One reader's file ships to the client:** `design-system/src/question-markers.ts`.

- `astro.config.ts:9` assigns `question-markers.ts` to the `shared-core` client chunk.
- Client callers: `ArtifactLayout.astro:84` (`questionsInDocument`), `library-revisit.ts:2-6` (`libraryQuestionsInDocument`, `questionAnchor`), `state.ts:3` (`numbered`), `state-notices.ts:3` (`questionAnchor`), `artifact-attempt.ts:3` (`questionAnchor`, `questionElement`).
- Verified at `88c57f3` (`dist/_astro/shared-core.*.js`, 2,716 B): Rolldown currently tree-shakes `questionStartTags`, `readQuestions`, `jsonInBlock`, `*InBlock` and `unescapedAttribute` out of the client bundle.
- **How this changes the calculus:** any option that replaces `questionStartTags`/`jsonInBlock` with a shared HTML reader or parser **must split build-time HTML reading out of `question-markers.ts`** (into a build-only module such as `question-html.ts` or an internal build export) rather than importing a parser into `question-markers.ts`. That guarantees zero bytes, zero risk of Rollup retaining parser setup code, and zero Node-only leakage into `shared-core`. Every other reader in the inventory is strictly build-time or CLI-only.

## Where readers disagree today

1. **Four incompatible entity decoders (and several readers with none):**
   - `html-attributes.ts:7-9` (`html-tags.ts`, `question-markers.ts`, `statements.ts`, `component-rules.ts`): `&quot;` and `&amp;` only (single-order `.replaceAll("&quot;", '"').replaceAll("&amp;", "&")`). Misses `&#39;`, `&lt;`, `&gt;`, `&#32;`, `&nbsp;` — **all five of which appear in `dist/rsa-from-scratch/index.html` today** (verified at `88c57f3`: 244 `&quot;`, 7 `&nbsp;`, 6 `&#32;`, 5 `&lt;`, 2 `&#39;`, 1 `&gt;`). Note Astro 7's `escapeHTML` escapes `'` as `&#39;`, never `&apos;`.
   - `src/built-output.ts:155`: hand-rolled inline copy of `html-attributes.ts` (`&quot;` and `&amp;` only).
   - `design-system/src/plain-text.ts:11-17,53-59`: single-pass numeric (`&#x…;`, `&#…;`) + 5 named entities (`amp`, `lt`, `gt`, `quot`, `apos` — missing `&nbsp;`).
   - `src/math-font.ts:23-30,121-128`: numeric + 6 named entities (adds `nbsp`), **but** chains three `.replace()` passes, causing double-decoding (`&#38;lt;` -> `&lt;` -> `<`).
   - `artifact-outline.ts`, `verify-browser.ts`, `look.ts`, `build-id.ts`: no entity decoding.
2. **Five different attribute-quoting rules:**
   - Double quotes only: `html-tags.ts`, `question-markers.ts`, `artifact-outline.ts`, `ArtifactFrame.astro:48`, `statements.ts`, `component-rules.ts`, `built-output.ts`, `first-paint.ts`, `build-id.ts`, `stepper.ts:77`.
   - Double or single quotes: `look.ts`, `verify-browser.ts`.
   - Double, single, or unquoted (and spaces around `=`): `math-font.ts:18` (`normalVariant`), `first-paint.ts:11` (`anyModuleScript`).
   - Boolean / valueless attributes (`data-foo` with no `=""`, which Astro 7 emits for `""` dynamic props): `built-output.ts:145` matches them in `startTag` then **drops them** in `attributes()` (`:153`); `html-tags.ts:52` drops them; `stepper.ts:76` and `Stage.astro:655` match them (`\sdata-marks\b`).
3. **Handling of `>` inside attribute values:**
   - Quote-aware (`(?:[^>"']|"[^"]*"|'[^']*')*`): `html-tags.ts:22`, `plain-text.ts:9`, `artifact-outline.ts:23`, `built-output.ts:145` (double quotes only), `component-rules.ts:71` (double quotes only).
   - Breaks on `>` inside an attribute (`[^>]*`): `artifact-outline.ts:22`, `ArtifactFrame.astro:48`, `first-paint.ts:10-11`, `math-font.ts:17,81,89`, `build-id.ts:8`, `look.ts:196`, `verify-browser.ts:54,57`, `html-validate.ts:38`, `statements.ts:98`, `stepper.ts:76`.
4. **Skipping comments and `<script>`/`<style>` raw bodies:**
   - Skips `<!--…-->`, `<script>`, `<style>`: `html-tags.ts:22` only (and only lowercase `script`/`style`).
   - Skips none of them: `built-output.ts`, `question-markers.ts`, `artifact-outline.ts`, `plain-text.ts`, `component-rules.ts`, `first-paint.ts`, `math-font.ts`, `look.ts`, `verify-browser.ts`, `build-id.ts`.
5. **Attribute-order coupling:**
   - Hardcodes exact order: `question-markers.ts:22` (spread-first constraint on `Question.astro`/`Matching.astro`), `component-rules.ts:71` (`<template>`), `statements.ts:127-130`, `first-paint.ts:10`, `stepper.ts:77`, `question-markers.ts:68`.
   - Order-independent: `html-tags.ts`, `built-output.ts`, `artifact-outline.ts`, `look.ts`, `verify-browser.ts`, `math-font.ts:18`.
6. **Colon-prefixed attribute names (e.g. `xmlns:xlink`):**
   - Allowed: `html-tags.ts:22` (`[\w:-]*`).
   - Rejected (silently drops the whole start tag): `built-output.ts:145` (`[\w-]+`), already dropping 6 D2 `<svg>` tags on `rsa-from-scratch`.

## Measurements on the built site (at `88c57f3`)

Measured via `scripts/heavy node` on all 25 HTML pages of the public build (`1.70 MiB` / `1,778,111 B`, `26,059` start tags; `rsa-from-scratch/index.html` is `217 KB`). A private build with ~35 pages is roughly 3–5× larger (~5–8 MiB), still well under the 4 GB `scripts/heavy` scope unless a full DOM implementation is held in memory.

| Parser / reader over all 25 built pages (1.70 MiB) | Median wall time | Peak heap / RSS | Notes |
| --- | ---: | ---: | --- |
| Current `html-tags.ts` streaming scan | 5.5 ms | 41.0 / 124.6 MB | Generator; ~0 MB retained |
| Current `math-font.ts` regex scan | 2.4 ms | 39.1 / 124.6 MB | Regex over `<math>` only |
| Current `built-output.ts` `tagsIn` | 22.6 ms | 39.5 / 124.6 MB | Retains +4.6 MB heap for 26,059 `Map`s |
| Shared streaming tokenizer + full attr parser (Option 2 prototype) | 18.1 ms | 39.1 / 124.6 MB | Faster than current `tagsIn`, handles all quoting + `:` + comments/`<script>` |
| `ultrahtml@1.7.0` (in `pnpm-lock.yaml` via `astro`) | 22.8 ms | 41.6 / 124.8 MB | **Disqualified:** regex `[^>]*?` breaks on `>` inside quotes, drops unquoted/boolean attrs, does not decode entities (verified empirically) |
| `html-validate@11.16.2` `Parser` (root `devDependency`) | 243.0 ms | 84.1 / 183.5 MB | 10× slower; coupled to `html-validate` config; root `devDependency` only |
| `happy-dom@21.0.4` `DOMParser` (root `devDependency`) | 302.8 ms | 605.0 / 709.9 MB | **Disqualified for build:** retains +138.3 MB for 25 docs (RSS 860 MB); OOM risk on larger private builds inside 4 GB scope |

**Parsers checked in `pnpm-lock.yaml`:** neither `htmlparser2` nor `parse5` is installed today. `ultrahtml@1.7.0` is present via `astro`, and `domelementtype@2.3.0`, `domhandler@5.0.3`, `domutils@3.2.2`, `entities@4.5.0`/`7.0.1` are already in `pnpm-lock.yaml` (via `happy-dom`, `css-select`, `svgo`).

## Options

### Option 1: Keep the regex readers, fix live bugs, and pin Astro's output shape at seam 1

- **Interface:** unchanged. No new module.
- **What moves:** nothing moves. Fix the live/silent bugs in place:
  1. `src/built-output.ts:145`: allow `:` in attribute names (`[\w:-]+`), skip `<!--…-->`/`<script>`/`<style>`, handle single/unquoted/boolean attributes, and import `unescapedAttribute` instead of copying it.
  2. `src/math-font.ts:121-128`: single-pass entity decoding (fixes double-decoding).
  3. `scripts/look.ts:196`: fail loudly (like `verify-browser.ts:55`) when `lang` is missing instead of defaulting to `""`.
  4. Add seam-1 assertions in `tests/check` for every currently silent path: `.artifact-fold` placement between lede and first `<h2>` (`ArtifactFrame.astro:48`), `.artifact-section-link` `aria-label` on a math heading (`plain-text.ts`), a link inside an `<h2>` (`artifact-outline.ts:23`), `id`/`href` on a tag with `xmlns:xlink` (`built-output.ts`), and an entity inside `<mi>` (`math-font.ts`).
- **Build time and memory:** unchanged (~22.6 ms `tagsIn`, +4.6 MB retained heap on the public build).
- **New dependency:** none.
- **Client impact:** none.
- **Testing at existing seams:** seam 1 (`tests/check`) only. Pins Astro's current output shape so a global Astro upgrade fails `pnpm check` rather than slipping through silently.
- **Diff size and regression risks:** ~30 lines of fixes + ~70 lines of seam-1 tests. Very low regression risk.
- **Depth and locality:** **no deepening.** All 10+ regex readers remain separate; `question-markers.ts:22` keeps its spread-first invariant; entity decoding stays split across 4 implementations; the next build-time pass will still write its own regexes.

### Option 2: One shared zero-dependency streaming HTML reader module

Deepen `design-system/src/html-tags.ts` into the single build-time HTML reader module (`design-system/src/html-reader.ts`, exported as `@artifactory/design-system/html-reader`), keeping zero new dependencies.

- **Interface:**

  ```ts
  // design-system/src/html-reader.ts (build-time only; never imported by client scripts)
  export type HtmlToken =
    | {
        kind: "open";
        name: string;                                  // lowercased tag name
        attributes: ReadonlyMap<string, string>;       // lowercased names, decoded values, "" for boolean
        selfClosing: boolean;                          // void element or trailing "/"
        depth: number;                                 // open ancestor count
        start: number;                                 // offset of "<"
        end: number;                                   // offset of ">"
        insertAt: number;                              // before "/" on self-closing tags, else end
      }
    | { kind: "close"; name: string; depth: number; start: number; end: number }
    | { kind: "text"; raw: string; decoded: string; depth: number; start: number; end: number }
    | {
        kind: "raw";                                   // <script> or <style>: tag parsed, body opaque
        name: "script" | "style";
        attributes: ReadonlyMap<string, string>;
        content: string;                               // raw body, never entity-decoded
        depth: number;
        start: number;
        tagEnd: number;
        end: number;                                   // offset of closing ">"
      };

  export function scanHtml(html: string): Iterable<HtmlToken>;
  export function decodeHtmlEntities(text: string): string;
  export interface Replacement { start: number; end: number; text: string }
  export function applyReplacements(html: string, edits: readonly Replacement[]): string;
  ```

- **What moves:**
  - `design-system/src/html-tags.ts` is replaced by `design-system/src/html-reader.ts` (~130–160 lines: one quote-aware tokenizer skipping comments and case-insensitive `<script>`/`<style>`, one attribute parser supporting double/single/unquoted/boolean/`colon` names, one single-pass entity decoder for numeric + core named entities `amp`/`lt`/`gt`/`quot`/`apos`/`nbsp`, and `applyReplacements`). `html-attributes.ts` keeps `escapedAttribute` (used by HTML writers) and drops `unescapedAttribute` (or forwards to `decodeHtmlEntities`).
  - **Client split:** `question-markers.ts` keeps only the client/writer surface (`questionAnchor`, `questionAttributes`, `numbered`, `questionsBlock`, `questionsInDocument`, `libraryQuestionsBlock`, `libraryQuestionsInDocument`, `questionElement`). Build-time readers (`readQuestions`, `questionsInBlock`, `placedQuestionsInBlock`, `libraryQuestionsInBlock`) move to `design-system/src/question-html.ts` (exported as `@artifactory/design-system/question-html`), calling `scanHtml`. **`questionStartTags`'s spread-first attribute-order constraint disappears.**
  - All build-time & script callers migrate to `scanHtml` / `applyReplacements`:
    - `page-numbers.ts` (uses `insertAt`, whitespace-split `class` via `/\s+/`),
    - `statements.ts` (`statementsAndProofs`, `numberSlot`, `citation`, `unresolvedCitation`, `withRunInLabel`; removes hardcoded attribute order),
    - `artifact-outline.ts` (`sectionStart`, `link` stripping), `ArtifactFrame.astro:48` (`firstSection`), `plain-text.ts` (replaces its custom regex parser and 5-entity decoder),
    - `component-rules.ts` (`componentsOnPage`; removes hardcoded `<template>` attribute order),
    - `stepper.ts:74-119` & `Stage.astro:655` (removes hardcoded `class`/`data-line` order),
    - `src/built-output.ts` (`tagsIn` replaced by `scanHtml`, fixing `xmlns:xlink` and boolean attributes),
    - `src/first-paint.ts` (matches `kind: "raw", name: "script"` with `attributes.get("type")?.toLowerCase() === "module"` after `</head>`; keeps loud failure checks),
    - `src/build-id.ts` (finds `<html>` with `data-build-id === ""`),
    - `src/math-font.ts` (walks `<math>` open/close depth, reads `text.decoded` directly, checks `<mi>`'s `attributes.get("mathvariant")`, checks `kind: "raw", name: "script"` with `id === "library-questions"` for `\u003cmath`),
    - `scripts/look.ts:196` (fails loudly if `lang` missing), `scripts/verify-browser.ts:54-62`, `scripts/check/steps/html-validate.ts:38`.
  - `split-at-rule.ts`, `list-items.ts`, `single-choice.ts`, `matching.ts`, `Proof.astro:49` can either stay (small Satteri slot-HTML helpers) or migrate in a follow-up (see Question 2).
- **Build time and memory (measured):** 18.1 ms median across all 25 built pages (1.70 MiB), ~0 MB retained streaming (faster than current `built-output.ts`'s 22.6 ms). Also easy to eliminate `statement-failures.ts`'s double scan of every artifact page.
- **New dependency:** none.
- **Client impact:** none (verified by splitting `question-markers.ts` and comparing `dist/_astro/shared-core.*.js` and per-page JS bytes raw/Brotli before and after).
- **Testing at existing seams:** every caller is tested at seam 1 (`tests/check`), plus Option 1's new seam-1 assertions for the currently silent paths. Under `CODING_STANDARDS.md`, `html-reader.ts` gets no unit-test file of its own (internal to the build); seam-1 tests verify the deployed output. Note the trade-off: seam-1 fixtures only feed Astro's current HTML into `scanHtml`, so edge cases like single-quoted attributes or `>` in attributes wouldn't be exercised by seam-1 tests unless either a fixture injects raw HTML (possible in MDX) or the owner approves testing the reader directly.
- **Diff size and regression risks:** ~+150 lines new `html-reader.ts`, ~−200/+120 lines across ~14 callers, ~+70 lines seam-1 tests (roughly +150 lines net). Regression risks: moderate surface area touched; custom tokenizer still handles only the 6 core named entities + numeric refs (not all ~2,100 HTML5 named character references) and doesn't perform WHATWG HTML5 error recovery on malformed HTML (mitigated because Astro/Satteri output is well-formed and gated by `html-validate`).
- **Depth and locality:** **deep module.** One small interface (`scanHtml`, `decodeHtmlEntities`, `applyReplacements`) hides quoting, attribute order, entity decoding, comment/`<script>`/`<style>` skipping, and offset splicing for ~14 callers. Passes the deletion test: deleting it reintroduces 10+ diverging regexes.

### Option 3: One shared build-time HTML reader module backed by `htmlparser2` (or `parse5`)

Same deep **interface** (`design-system/src/html-reader.ts`), same `question-markers.ts` client split, and same caller migrations as Option 2 — but `html-reader.ts`'s **implementation** delegates tokenization and HTML5 entity decoding to a real maintained parser instead of a hand-written regex tokenizer.

- **Interface:** identical to Option 2 (`scanHtml`, `decodeHtmlEntities`, `applyReplacements`). Callers see no parser-specific types, so the parser sits behind one internal seam and can be swapped later without touching any caller.
- **Two parser adapters compared:**
  - **3a. `htmlparser2` (`12.0.0`, MIT, actively maintained by `fb55`) — better fit:**
    - *Dependencies:* `domelementtype`, `domhandler`, `domutils`, `entities` — **all 4 are already in `pnpm-lock.yaml`** (only `htmlparser2` itself is new, declared in `design-system/package.json`).
    - *Streaming, zero DOM tree:* `new Parser({ onopentag, onclosetag, ontext })` scans in one pass without allocating an AST, exposes exact `parser.startIndex` and `parser.endIndex` offsets on every tag (so `applyReplacements` splices straight into the original string without re-serializing HTML), skips comments and `<script>`/`<style>` raw text properly (without entity-decoding `<script>` bodies), handles every HTML quoting style, boolean attributes, colon-prefixed names, `>` inside attributes, and decodes **all ~2,100 HTML5 named + numeric character references** via `entities` in a single pass.
    - *Build time and memory (estimate — not installed to measure locally):* `htmlparser2` is a JS character state machine (~10–30 MB/s in Node 22), so an estimated **~50–150 ms** for the 25-page public build (1.70 MiB) and **~250–600 ms** for a ~35-page private build (~5–8 MiB), with negligible heap (~1–5 MB streaming, no AST held). To be measured during implementation before merging.
    - *Limitation:* forgiving tokenizer, not a full WHATWG tree-construction algorithm (e.g., no implicit `</p>` closure or `<template>` DocumentFragment separation). Fine for well-formed Astro + `html-validate` output, and actually simpler for `<template data-component-rule>` markers.
  - **3b. `parse5` (`8.1.1`, MIT, actively maintained by `inikulin`) — heavier alternative:**
    - *Dependencies:* `entities` only (already in `pnpm-lock.yaml`).
    - *Strength:* 100% WHATWG HTML5 spec-compliant tree builder (foreign `<svg>`/`<math>` namespaces, `<template>` fragments); `{ sourceCodeLocationInfo: true }` supplies `startTag.startOffset`/`endOffset`.
    - *Weakness:* always builds an AST + location objects (~3–4× slower than `htmlparser2`, estimated ~170–500 ms for 1.70 MiB, higher GC/heap if retained across pages), and forces callers to distinguish `parse()` (full document, synthesizes `<html>`/`<head>`/`<body>`) vs `parseFragment()` (ArtifactFrame SSR content).
- **What moves:** identical caller moves to Option 2, with `html-reader.ts` shrinking to ~70–90 lines wrapping `htmlparser2.Parser` (instead of ~150 lines of hand-written regexes).
- **Client impact:** none (same split of `question-markers.ts`; `htmlparser2` is build-time only, verified against `shared-core` and per-page JS bundles).
- **Testing at existing seams:** same as Option 2 (seam 1 `tests/check` + Option 1's new seam-1 assertions). Because the parser itself is upstream-tested against the HTML5 tokenizer and entity suite, not having direct unit tests on `html-reader.ts` is far less risky than under Option 2!
- **Diff size and regression risks:** ~+80 lines `html-reader.ts`, ~−200/+120 lines across ~14 callers, ~+70 lines seam-1 tests (roughly +80 lines net), plus 1 new MIT dependency (`htmlparser2`). Regression risks: same caller-migration surface as Option 2, lower tokenizer-bug risk. Verify `htmlparser2`'s `startIndex`/`endIndex` on self-closing tags (`/>`) and `<script>`/`<style>` raw text, and measure build time + RSS on both the public build and a scaled fixture before merging.
- **Depth and locality:** **highest depth and locality.** One small interface backed by a battle-tested HTML tokenizer + full HTML5 entity table; no custom HTML regexes left in any build pass.

## Recommendation

**Option 3a (`htmlparser2` behind `design-system/src/html-reader.ts`),** with the `question-markers.ts` build/client split and Option 1's missing seam-1 assertions included.

Reasons:
1. **Keeping the regexes (Option 1) is no longer cheap.** The spec deferred candidate 4 until the build-time passes next changed; `src/math-font.ts` just landed and immediately added another ad-hoc regex set and a fourth, double-decoding entity decoder. Meanwhile `src/built-output.ts` is already silently dropping all 6 D2 `<svg xmlns:xlink>` tags on `rsa-from-scratch`, `question-markers.ts` still breaks silently if anything lands before `{...questionAttributes()}`, and `ArtifactFrame.astro:48`, `plain-text.ts`, `math-font.ts` and `look.ts` have silent failure modes that pass `pnpm check`.
2. **`htmlparser2` earns its dependency under `CODING_STANDARDS.md`.** A few lines of regex cannot reliably handle HTML5 tokenization + all HTML5 character references (`&#39;`, `&#32;`, `&nbsp;`, `&lt;`, `&gt;` already appear in `rsa-from-scratch`). `htmlparser2` is MIT-licensed, actively maintained, streaming (zero DOM tree allocation, safe in the 4 GB scope), gives exact source offsets for `applyReplacements`, and every one of its 4 sub-dependencies is already in `pnpm-lock.yaml`. Its wrapper is half the size of Option 2's hand-written tokenizer and removes the gap of having no unit-test seam for a custom tokenizer.
3. **Option 2 is a clean fallback** if the owner prefers zero new dependencies: it exposes the exact same `html-reader.ts` interface (measured at 18.1 ms on the public build), so switching between Option 2 and Option 3a later touches only one file.

## Questions for the owner

1. **Which option:** 1 (keep regexes + fix live bugs + seam-1 tests), 2 (one zero-dependency streaming reader module), or 3a (one reader module backed by `htmlparser2`, MIT; or 3b `parse5`)? This blocks writing the implementation checklist.
2. **If Option 2 or 3 — scope of the component slot-HTML helpers:** should Satteri slot-HTML readers (`split-at-rule.ts`, `list-items.ts`, `single-choice.ts`, `matching.ts`, `Proof.astro:49`) stay as they are, or move onto `html-reader.ts` too?
   - (a) Leave them out (except `stepper.ts:77`, which hardcodes `class`/`data-line` attribute order): they inspect small Satteri-rendered Markdown fragments (`<hr>`, `<ol>`/`<ul>`/`<li>`/`<p>`), not Astro component attributes, and have full seam-1 coverage.
   - (b) Move them onto `html-reader.ts` too for complete uniformity.

   I'd pick **(a)** to keep the first diff focused on Astro/built-HTML passes.

## What to build

Option 3a and scope (a), as the owner chose (see the 2026-12-15 decision below).

- [x] **Measure first, before any caller moves.** Install `htmlparser2` in `design-system`, write `html-reader.ts`'s `scanHtml` on it, and measure it over every built page of the public build and of the owner's private build (A/B in `/tmp`, as the performance pass did), against today's readers: wall time and peak memory. If it adds more than 0.5 s to the public build, more than 1.5 s to the private build, or more than 200 MB of peak memory to either, stop and report, so the orchestrator can switch to option 2 behind the same interface.
- [x] `design-system/src/html-reader.ts` (`scanHtml`, `applyReplacements`) backed by `htmlparser2`, build-time only. (`decodeHtmlEntities` was dropped: no caller needed it once `scanHtml` gives decoded text. See the 2026-12-15 verification comment.)
- [x] Build-time question reading moves out of `question-markers.ts` into `question-html.ts`; `questionStartTags`'s attribute-order rule goes. No client bundle changes: every built page's JS files, requests and bytes are byte-identical before and after.
- [x] Every build-time and script reader listed under option 2's "What moves" uses the reader, including `src/math-font.ts`, `stepper.ts:77` and `Stage.astro:655`. The other Satteri slot-HTML helpers (`split-at-rule.ts`, `list-items.ts`, `single-choice.ts`, `matching.ts`, `Proof.astro:49`) stay as they are.
- [x] Option 1's seam-1 assertions for every path that is silent today, each red on a deliberately broken reader before green.
- [x] **The oracle:** `dist/` is byte-identical before and after (build IDs normalised) on the public build and on the owner's private build. Any difference is a finding to explain and fix, not to accept.
- [x] Build time and peak memory, before and after, public and private, in the closing comment.
- [x] `pnpm check` passes on the closing commit, with `applicability: current`.

## Comments

### 2026-12-15: filed

Filed by a design sub-agent of the orchestrator thread, from a reading and measurement of the code at `88c57f3`. No product code changed.

**Unresolved:** questions 1 and 2 above, for the owner. They block only this ticket.

### 2026-12-15: the orchestrator's reading

Two claims above are latent gaps rather than live bugs, checked against `rsa-from-scratch`'s built page at `88c57f3`:

- The six D2 `<svg … xmlns:xlink="…">` root tags `startTag` drops carry no `id`, `href` or `src`, and the page has no `xlink:href`, so the link and target checks lose nothing today. The gap is real for a future tag that has both a colon attribute and a link or target.
- `decodeEntities` in `src/math-font.ts` does decode twice, but the worst case is one spare code point in the math cut, never a missing one.

Option 3a's build time for `htmlparser2` is an estimate, not a measurement. Whichever of 2 or 3 the owner picks, the implementation's oracle is that `dist/` is byte-identical before and after on the public build and on the owner's private build, with the build's time and peak memory measured on both.

### 2026-12-15: the owner's decision

**Approved:** option 3a (one build-time reader backed by `htmlparser2`) and, for question 2, scope (a). The owner accepted the orchestrator's recommendation in the orchestrator thread on 2026-12-15. The recommendation carried a condition: measure first, and fall back to option 2 behind the same interface if the parser's build cost is far above the estimate. That condition is the checklist's first item. The status moves to `ready-for-agent`.

### 2026-12-15: resolved

Implemented option 3a (`htmlparser2@12.0.0`, MIT, in `design-system/package.json`) and scope (a) on branch `t3/one-html-reader` from `0947dd6`.

**Commits:**

- `8a2c785` ticket: claim 10, one reader of rendered HTML for build-time passes
- `b6f03b5` feat(html-reader): add htmlparser2-backed reader and split build-time question reading
- `fa96cca` refactor(html-reader): migrate page-numbers and statements off html-tags
- `3320337` refactor(html-reader): migrate plain-text, artifact-outline and ArtifactFrame
- `91e5fc1` refactor(html-reader): migrate component-rules, stepper and Stage
- `2ce6cee` refactor(html-reader): migrate built-output tag scanning to html-reader
- `e9f3939` refactor(html-reader): migrate first-paint and build-id to html-reader
- `60bb519` refactor(html-reader): migrate math-font formula scanning to html-reader
- `ca92e7b` refactor(html-reader): migrate look, verify-browser and html-validate to html-reader
- `abd100c` test(check): cover previously silent HTML reader paths at seam 1
- `46eeab2` perf(html-reader): stream chunks for early exit and reuse per-page tokens in build
- `fa107c8` fix(stage): check Astro.slots.has before rendering default slot
- closing commit on this ticket

**What changed:**

- Added `design-system/src/html-reader.ts` (`scanHtml`, `applyReplacements`, `tokensOf`) backed by `htmlparser2@12.0.0`, streaming chunks incrementally so early-exit callers (`build-id`, `look`, `html-validate`, `firstSectionOffset`, `withRunInLabel`) parse only the leading prefix.
- Split build-time question reading (`readQuestions`, `questionOnTag`, `questionsInBlock`, `placedQuestionsInBlock`, `libraryQuestionsInBlock`) out of `design-system/src/question-markers.ts` into `design-system/src/question-html.ts`, removing `questionStartTags`'s spread-first attribute-order coupling with zero change to any client bundle.
- Migrated all build-time and script HTML readers listed in scope (a) (`page-numbers.ts`, `statements.ts`, `statement-failures.ts`, `plain-text.ts`, `artifact-outline.ts`, `ArtifactFrame.astro`, `component-rules.ts`, `stepper.ts`, `Stage.astro`, `src/built-output.ts`, `src/component-rule-failures.ts`, `src/library-questions.ts`, `src/first-paint.ts`, `src/build-id.ts`, `src/math-font.ts`, `scripts/look.ts`, `scripts/verify-browser.ts`, `scripts/check/steps/html-validate.ts`), removed `design-system/src/html-tags.ts` and `unescapedAttribute` from `html-attributes.ts`, and made `scripts/look.ts` fail loudly when `<html lang>` is missing or invalid. Left the other Satteri slot-HTML helpers (`split-at-rule.ts`, `list-items.ts`, `single-choice.ts`, `matching.ts`, `Proof.astro`) untouched per scope (a).
- Reused each page's single token scan across `built-output.ts` (`tags`, `components`, `questions`, `placedQuestions`, `statements`, `firstPaint`) and combined `outline`'s heading and question scan into one pass so the full build stays well within the time and memory thresholds.

**Measure-first parser benchmark (before migrating callers):**

| Built site | Old `html-tags.ts` | Old `math-font.ts` | Old `built-output.ts` `tagsIn` | New `scanHtml` (streaming) | New `scanHtml` → `tagsIn` |
| --- | ---: | ---: | ---: | ---: | ---: |
| Public (25 pages, 1.70 MiB, 25,669 open + 431 raw tags) | 10.9 ms (97.7 MB RSS) | 2.8 ms (97.7 MB RSS) | 30.1 ms (148.2 MB RSS) | 33.7 ms (153.8 MB RSS) | 36.8 ms (163.5 MB RSS) |
| Private (55 pages, 7.39 MiB, 103,711 open + 1,017 raw tags) | 44.6 ms (147.5 MB RSS) | 6.2 ms (147.5 MB RSS) | 157.8 ms (270.0 MB RSS) | 153.8 ms (272.7 MB RSS) | 186.4 ms (354.5 MB RSS) |

Sanity errors on offsets/invariants across all 25 public and 55 private pages: 0.

**Byte-identical oracle (`dist/` with random `data-build-id` UUID normalized, plus `dist-worker/question-manifest.json` and `dist-worker/public-paths.json`):**

- Public (`0947dd6` → `46eeab2`): **0 diffs**, 107/107 files, 25 HTML pages, 42 JS files, `shared-core.CuwKsf2y.js` = 2,716 B (unchanged hash, bytes and per-page JS requests/bytes).
- Private A/B (detached temporary worktrees removed afterwards; private repo untouched): **0 diffs**, 146/146 files, 55 HTML pages, 52 JS files, `shared-core.CuwKsf2y.js` = 2,716 B (unchanged hash, bytes and per-page JS requests/bytes).

**Build time and peak memory before and after (3× interleaved warm `astro build`, median / max):**

| Build | Metric | Before (`0947dd6`) | After (`46eeab2`) | Delta | Threshold |
| --- | --- | ---: | ---: | ---: | ---: |
| Public (25 pages) | Wall time (median) | 3,327 ms | 3,643 ms | +316 ms (+0.32 s) | ≤ +0.5 s |
| Public (25 pages) | Peak RSS (median / max) | 798.9 / 802.8 MB | 802.4 / 815.2 MB | +3.5 MB (+12.4 MB max) | ≤ +200 MB |
| Private (55 pages) | Wall time (median) | 10,887 ms | 11,857 ms | +970 ms (+0.97 s) | ≤ +1.5 s |
| Private (55 pages) | Peak RSS (median / max) | 954.3 / 962.0 MB | 962.6 / 965.8 MB | +8.3 MB (+3.8 MB max) | ≤ +200 MB |

**Seam-1 assertions (all verified RED on deliberately broken readers before GREEN):**

- `.artifact-fold` placed between lede and first `<h2>` (`tests/check/library-and-question-manifest.test.ts`): RED when `firstSectionOffset` returns `undefined`, GREEN on fix.
- `.artifact-section-link` plain-text `aria-label` on a math heading (`tests/check/library-and-question-manifest.test.ts`): RED when `plainText` returns `""`, GREEN on fix.
- Links inside `<h2>` stripped from contents titles (`tests/check/library-and-question-manifest.test.ts`): RED when `stripLinks` is a no-op, GREEN on fix.
- `id` and `href` checked on tags carrying `xmlns:xlink` (`tests/check/valid-artifacts.test.ts` and `tests/check/artifact-failures.test.ts`): RED when `tagsIn` skips `xmlns:xlink` tags, GREEN on fix.
- Entity inside `<mi>` (`<mi>&lt;</mi>`) decoded for the site math-font cut (`tests/check/valid-artifacts.test.ts`): RED when `scanMathOnPage` reads raw instead of decoded text, GREEN on fix.

**Validation:** full `scripts/heavy pnpm check` run on the closing commit with 0 failures and `check.applicability: current`.

### 2026-12-15: verified

An independent verifier reviewed `0947dd6..221864a` and reran every measurement itself. Verdict: merge. The commit IDs in this ticket are the ones after rebasing onto `3d0e45b`, which added only a store test, a docs paragraph and a ticket file.

- **The oracle at the final commit.** The resolved comment's oracle and timings stop at `46eeab2`, before `fa107c8`. The verifier diffed every file in `dist/` and `dist-worker/` at `221864a` against `0947dd6`, normalising only the random build ID. It ran both the default state build and `PUBLIC_STATE_TRANSPORT=http`, on the public build and on the owner's private build. Everything was identical, client JS included.
- **`fa107c8` is a migration step, not a bug fix.** With the old line restored, the build fails on `/catalog/stage`: Astro returns `undefined` for a missing slot, and the reader needs a string. The slotless catalog Stage page is byte-identical before and after.
- **Build time and memory, interleaved after a warm-up:**
  - public: +155 ms and +11 MB over 5 runs a side;
  - private: +1,086 ms and +40 MB over 4 runs a side.

  Both are within the thresholds. The private build uses about 73% of its time budget, and that cost grows with private content. `pnpm check` takes 359.1 s at `0947dd6` and 360.6 s at `221864a`, one cold run each.
- **Tests.** The verifier broke the reader five ways of its own. Each break turned its new seam-1 assertion red.
- **Corrections to the resolved comment:**
  - `c7d0dfb` failed ESLint (`no-unnecessary-condition` at `Stage.astro:636`); `fa107c8` fixed it.
  - `htmlparser2` added 7 packages to `pnpm-lock.yaml`, not only itself. All are MIT or BSD-2-Clause.
- **Removed before merging.** `decodeHtmlEntities` had no caller, and knip can't see that through a package export. Text tokens' `raw` field was never read.

**Left as they are:**

- **The parser closes some elements itself.** htmlparser2 closes some elements implicitly where HTML doesn't, at `html-reader.ts`'s `onopentag`/`onclosetag`. For valid HTML like `<button><output>…</output></button>`, the reader puts the `output` beside the button and drops `</button>`. The old reader got this right. Nothing on the site produces this shape today, and the oracle shows no output change. A future component that did would get wrong question numbering and statement handling. This is [ticket 11](11-the-html-reader-keeps-the-nesting-it-reads.md).
- **A trailing slash inside an unquoted attribute.** `<a href=/x/>` is read as self-closing, so an insertion would land inside the attribute. The old reader did the same, and Astro always quotes attributes.
- **Two regexes remain.** `src/build-id.ts:13` and html-validate's cache key still match the `<html>` start tag with a regex. Both are harmless, but "no custom HTML regexes left in any build pass" isn't literally true.
