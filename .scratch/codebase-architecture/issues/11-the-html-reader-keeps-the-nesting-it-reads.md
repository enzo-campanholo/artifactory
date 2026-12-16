# 11: The HTML reader keeps the nesting it reads

Status: resolved

Source: [ticket 10](10-one-reader-of-rendered-html-for-build-time-passes.md)'s 2026-12-15 verification comment.

**Problem:** `design-system/src/html-reader.ts` drives `htmlparser2`'s `Parser`, which closes some elements implicitly where HTML doesn't. It reports those closes as implied (`isImplied`). For example, for valid HTML like `<button><output>…</output></button>`:

- the reader puts the `output` beside the button instead of inside it;
- it drops the `</button>`.

The regex reader ticket 10 replaced got this nesting right. Nothing the site builds has this shape today, and ticket 10's oracle shows the built site unchanged. A future component with it would get wrong token depths, so question numbering and statement handling would go wrong without any check failing.

**What to build:** the reader reports the nesting the source text has, whatever elements it holds, and keeps its interface (`scanHtml`, `applyReplacements`, `tokensOf`). One way is to drive `htmlparser2`'s `Tokenizer` directly instead of its `Parser`, keeping the entity decoding and offsets.

- [ ] A seam-1 or unit assertion, red first, covering at least one element pair `htmlparser2` closes implicitly but HTML nests. Superseded by the orchestrator's decision of 2026-12-15 below: a built-page test of an unclosed tag in a figure's SVG is the ticket's test, and the pairs are covered by the oracle and the code.
- [x] The built site is byte-identical before and after, on the public build and on the owner's private build, as in ticket 10's oracle.
- [x] Build time and peak memory, before and after, stay within ticket 10's thresholds.
- [x] `pnpm check` passes on the closing commit, with `applicability: current`.

## Comments

### 2026-12-15: approved

**Approved:** fix it now, with the checklist above. The orchestrator recommended it, and the owner agreed in the orchestrator thread on 2026-12-15.

### 2026-12-15: resolved

The reader now reports the nesting the source text has. Done on branch `t3/reader-keeps-nesting` from `15a202a`. The comment was revised after the independent verification: see the verification fixes comment below.

**Commits:**

- `60db4e3` ticket: claim 11, the HTML reader keeps the nesting it reads
- `a4372d0` fix(html-reader): keep the nesting the source has, reading htmlparser2's tokenizer events directly
- `34ba6c8` docs(test-seams): record the reader's nesting assertion at seam 1 (undone by `1eacd57`)
- `87f8089` ticket: close 11, the reader keeps the nesting it reads
- `1eacd57` test: drop the reader-level nesting test and its seam note, as the orchestrator decided
- `5ecc73d` fix(html-reader): close an end tag back to its open namesake, driving the exported Tokenizer
- `a2933e5` perf(html-reader): share each tag and attribute name, as the Parser's object keys did
- the closing commit that records this

**How:** `html-reader.ts` drives htmlparser2's `Tokenizer` directly.

- **The Tokenizer.** htmlparser2 12 exports `Tokenizer`, the `TokenizerCallbacks` type and `QuoteType` from its root entry. Its `exports` map restricts only subpaths. `SourceTokens` is a plain class implementing `TokenizerCallbacks`, so a callback a later version adds is a type error. `87f8089`'s comment said the package exports no `Tokenizer` and subclassed `Parser` instead. That was wrong: I had read only the top of the package's `index.ts`.
- **What doesn't run.** None of the `Parser`'s tree building, and so no `openImpliesClose`. An `output` in a `button` nests as written.
- **End tags.** `SourceTokens` keeps a stack of open element names, each with whether its children are SVG or MathML.
  - An end tag closes back to its nearest open namesake.
  - An end tag with no namesake open is ignored, as at `15a202a`.
  - Depth is the stack's length.
  - So one unclosed tag in a hand-written SVG closes with its parent, as a browser draws it. The SVG/MathML flag, which decides when `<script>`, `<style>` and `<title>` hold markup, recovers with the stack.
- **Kept as before:**
  - entity decoding in text and attributes;
  - raw text for `script` and `style`;
  - RCDATA for `title` and `textarea`;
  - CDATA as text inside SVG and MathML;
  - HTML's `image` read as `img` outside them;
  - every text offset (a tag's offsets are now where it is written, which differed after `</p >` or `</>` and in `<x / >`);
  - the streaming early exit;
  - the interface (`scanHtml`, `applyReplacements`, `tokensOf`).
- **Shared names.** Tag and attribute names come from one shared copy per name. The Parser stored them as object keys, which V8 keeps one copy of, and the build keeps every page's tokens. `htmlparser2` stays pinned at exactly `12.0.0`, and the parser stays behind `html-reader.ts`.

**Red, then green:**

- **The test.** In `tests/check/valid-artifacts.test.ts`, the `abertura` fixture now has a figure whose SVG leaves a `<text>` open, before `## Primeira`, and a paragraph after the heading.
  - The new test "numbers the section and clauses after a drawing that leaves a tag open, as a browser draws it" checks the heading's `data-number` (`1`) and the paragraph's (`1.1`).
  - The figure-series test now lists that figure (`4`) before "Ponto da primeira seção." (`1.1`).
- **Red** with `87f8089`'s reader: both failed. The heading and the paragraph had no number, and the section's figure was numbered `5`.
- **Green** on `5ecc73d`, and on `15a202a`'s reader too.
- **Dropped.** `87f8089`'s reader-level test of the form-control pairs is gone, by the orchestrator's decision below. Those pairs (an `output` or `datalist` in a `button`, a `button` in a `select`) are covered by the oracle and the code.

**Behaviour changes, none on any built page:**

- **The bug fixed:** HTML's nesting of the pairs `openImpliesClose` closes early.
- **Fixed for free:** `<a href=/x/>`, an unquoted value ending in `/`, is no longer read as self-closing, and its insertion point is before the `>`. This is ticket 10's verifier note. Inside SVG, what follows such a tag now nests in it, as a browser draws it.
- **Unchanged from `15a202a`:** unclosed elements close with an ancestor's end tag, and stray end tags other than `</p>` and `</br>` are ignored.
- **Malformed HTML outside SVG and MathML now nests as written.** html-validate reports every one of these as an error:
  - `<p><div>…</div></p>` nests;
  - a nested `<form>` is reported;
  - a stray `</p>` or `</br>` is ignored, where `15a202a` read it as a close and lost a level.

**The oracle:** `dist/` and `dist-worker/` built at `15a202a` and at `a2933e5`, diffed file by file, normalising only the random build ID. On the public build and on the owner's private build, each under the default state build and `PUBLIC_STATE_TRANSPORT=http`, there were 0 differences:

- public: 107 files in `dist/` (25 HTML pages, 42 JS files) and 3 in `dist-worker/`;
- private: 146 files in `dist/` (55 HTML pages, 52 JS files) and 3 in `dist-worker/`;
- client JS digests are identical on both sides of every pair.

The private builds used detached worktrees of the private copy at `be87131`, with everything outside `artifacts/` replaced from upstream at each commit. Those worktrees have been removed, and the private copy is clean and unchanged. The `15a202a` and `a2933e5` readers gave identical tokens, kinds, names, depths, offsets and attributes included, for all 703,224 tokens on all 160 built pages of those four builds.

**Build time and peak memory at `a2933e5`:** warm `astro build`, interleaved after a warm-up, 5 runs a side against `15a202a`.

| Build | Wall time median (mean) before → after | Delta | Peak RSS median before → after | Delta, median / max |
| --- | --- | ---: | --- | ---: |
| Public | 3,737 (3,733) → 3,551 (3,572) ms | −186 ms (−161 mean) | 705.9 → 708.6 MB | +2.7 / +6.4 MB |
| Private | 12,293 (12,226) → 11,890 (11,963) ms | −403 ms (−263 mean) | 879.5 → 877.9 MB | −1.6 / +3.9 MB |

- **Time:** the change uses none of ticket 10's remaining budget, and gives back about 0.2 s public and 0.3–0.4 s private.
- **Memory:** the verifier's +66 MiB private and +16 MiB public peaks at `87f8089` are gone. They came from two things:
  - **Per-token name strings.** Sliced from the page, every tag and attribute name was a string of its own, where the Parser had kept one copy of each as an object key. The build keeps every page's tokens.
  - **The chunks the `Parser` subclass kept.** It stored every chunk written to it until the page was read.
- **Measured alone**, holding every token of the 55 private pages after three passes:

  | Reader | Retained heap | Peak RSS | Time |
  | --- | ---: | ---: | ---: |
  | `15a202a` | 50.3 MiB | 197–199 MiB | 648–715 ms |
  | `87f8089` | 58.1 MiB | 245 MiB | 538–613 ms |
  | `a2933e5` | 47.9 MiB | 190–194 MiB | 508–537 ms |

**Validation:** full `scripts/heavy pnpm check` on this closing commit, 0 failures, `check.applicability: current`.

**Left undone:**

- The two `<html>` regexes ticket 10 left, `src/build-id.ts` and html-validate's cache key.
- A test of the form-control pairs, by the orchestrator's decision below.

### 2026-12-15: verification fixes

An independent verifier reviewed `87f8089` against `15a202a`. Verdict: merge after fixes. Its four findings and what changed:

- **F1:** end tags closed exactly one level, whatever their name, so one unclosed `<text>` in a figure's SVG shifted the rest of the page. Section and clause numbers went missing, figures were misnumbered, and one build failed on a correct statement. Fixed in `5ecc73d` with the stack of open elements, and tested through a built page.
- **F2:** the false claim that htmlparser2 12 exports no `Tokenizer`, and the `Parser` subclass that relied on it. Fixed in `5ecc73d`.
- **F3:** the peak-memory rise. Fixed in `5ecc73d` and `a2933e5`, as measured above.
- **F4:** the reader-level test. Dropped in `1eacd57`, as decided below.

### 2026-12-15: the orchestrator's decision on the test

**Decided by the orchestrator:** drop `tests/check/html-reader.test.ts` and its line in `docs/agents/test-seams.md`. `CODING_STANDARDS.md` says tests assert what an outside caller sees, and that a new seam needs the owner's agreement. This overrides the checklist's "or unit assertion" wording.

- The built-page test of an unclosed tag in a figure's SVG is the ticket's test.
- The form-control pairs (an `output` or `datalist` in a `button`, a `button` in a `select`) stay covered only by the oracle and the code. No build pass today reads inside a form control, so no built page can show their nesting.

### 2026-12-15: second verification

A second independent verifier reviewed `15a202a..1448437`. Verdict: merge. It checked:

- **The built site:** byte-identical, public and private, under the default state build and `PUBLIC_STATE_TRANSPORT=http`, client JS included.
- **Random documents:** the old and new readers agree on 30,000 random well-formed documents (1.1M tokens).
- **Malformed input:** every difference is intended or nests as a browser does. html-validate flags each HTML-level case, and inside SVG the stack recovers at the enclosing end tag, so none can make a failing check pass.
- **Build time:** public −0.10 s, private −0.52 s.
- **Peak memory:** public −7.8 MiB, private +11.4 MiB median. The private rise isn't significant: the ranges overlap.
- **`pnpm check`:** 0 failures, `applicability: current`.

The orchestrator then corrected the record above (offsets, stray `</p>` and `</br>`, the unquoted `/` inside SVG) and two code comments in `html-reader.ts` that claimed more than the code does.

**Not covered by a test:** ignoring a stray end tag, and the SVG/MathML flag recovering. Mutations of either leave the new test green. Covering them is optional, and the risk is low.

**Unresolved (the owner):** confirm the orchestrator's decision above. It set aside the checklist's reader-level test, the item the owner had approved. It blocks nothing.

### 2026-12-16: the owner confirmed

**Approved:** the owner confirmed the orchestrator's decision, in the orchestrator thread on 2026-12-16. The built-page test of an unclosed tag in a figure's SVG is this ticket's test, and no reader-level test is added. This supersedes the 2026-12-15 **Unresolved** above.
