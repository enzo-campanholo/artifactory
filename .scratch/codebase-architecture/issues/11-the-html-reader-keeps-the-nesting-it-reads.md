# 11: The HTML reader keeps the nesting it reads

Status: resolved

Source: [ticket 10](10-one-reader-of-rendered-html-for-build-time-passes.md)'s 2026-12-15 verification comment.

**Problem:** `design-system/src/html-reader.ts` drives `htmlparser2`'s `Parser`, which closes some elements implicitly where HTML doesn't. It reports those closes as implied (`isImplied`). For example, for valid HTML like `<button><output>…</output></button>`:

- the reader puts the `output` beside the button instead of inside it;
- it drops the `</button>`.

The regex reader ticket 10 replaced got this nesting right. Nothing the site builds has this shape today, and ticket 10's oracle shows the built site unchanged. A future component with it would get wrong token depths, so question numbering and statement handling would go wrong without any check failing.

**What to build:** the reader reports the nesting the source text has, whatever elements it holds, and keeps its interface (`scanHtml`, `applyReplacements`, `tokensOf`). One way is to drive `htmlparser2`'s `Tokenizer` directly instead of its `Parser`, keeping the entity decoding and offsets.

- [x] A seam-1 or unit assertion, red first, covering at least one element pair `htmlparser2` closes implicitly but HTML nests.
- [x] The built site is byte-identical before and after, on the public build and on the owner's private build, as in ticket 10's oracle.
- [x] Build time and peak memory, before and after, stay within ticket 10's thresholds.
- [x] `pnpm check` passes on the closing commit, with `applicability: current`.

## Comments

### 2026-12-15: approved

**Approved:** fix it now, with the checklist above. The orchestrator recommended it, and the owner agreed in the orchestrator thread on 2026-12-15.

### 2026-12-15: resolved

The reader now reports the nesting the source text has. Done on branch `t3/reader-keeps-nesting` from `15a202a`.

**Commits:**

- `60db4e3` ticket: claim 11, the HTML reader keeps the nesting it reads
- `a4372d0` fix(html-reader): keep the nesting the source has, reading htmlparser2's tokenizer events directly
- `34ba6c8` docs(test-seams): record the reader's nesting assertion at seam 1
- the closing commit on this ticket

**How:** `htmlparser2@12.0.0` doesn't export its `Tokenizer`: its `exports` map allows only `.`, `WritableStream` and `WebWritableStream`. Its `Parser`, though, is the Tokenizer's callback object, and those callbacks are public methods in its type declarations. So `html-reader.ts` now subclasses `Parser` as `SourceTokens` and overrides every one of them. It reads the Tokenizer's events directly, and none of the Parser's tree building runs: no `openImpliesClose`, no stray closing tag dropped, no phantom `</p>`. The Parser still feeds the Tokenizer chunk by chunk, so the streaming early exit stays. The reader keeps:

- entity decoding in text and attributes;
- raw text for `script` and `style`;
- RCDATA for `title` and `textarea`;
- the SVG and MathML context that decides when `<style>` and `<title>` hold markup, tracked per depth by source nesting;
- CDATA as text inside SVG and MathML;
- every offset the Parser reported;
- the interface (`scanHtml`, `applyReplacements`, `tokensOf`).

The parser is still only behind `html-reader.ts`, and `htmlparser2` is still pinned exactly, which this approach relies on.

**Red, then green:** `tests/check/html-reader.test.ts` reads three pairs htmlparser2 12's `openImpliesClose` closes but HTML nests: an `output` in a `button`, a `datalist` in a `button`, and a `button` in a `select` (the customizable select). Against the old reader, all 3 failed: the inner element came out beside the outer one, and the outer one's closing tag was missing. After the fix, all 3 pass.

**Why a unit assertion, not a built page:** the checklist allowed either. Every pair `openImpliesClose` gets wrong in valid HTML is phrasing content inside a form control. The wrong depth stays inside the outer element, because the Parser also drops the outer element's stray closing tag. Everything after it keeps its depth. So no build pass today can turn the bug into a different built page: section and clause numbers, equations, statements, proofs, figures, outlines and the math font all key on elements HTML doesn't allow inside a `button` or `select`. The problem statement's "question numbering and statement handling would go wrong" holds only for a future pass that reads inside such an element. `docs/agents/test-seams.md` now lists the assertion under seam 1.

**Behaviour changes, none on any built page** (checked against the old reader on hand-written HTML):

- The source nesting fixes:
  - a stray closing tag now closes one level;
  - a nested `<form>` is reported;
  - `<p><div>…</div></p>` nests as written, as the regex reader before ticket 10 did.
- `<a href=/x/>`, an unquoted value ending in `/`, is no longer read as self-closing, and its insertion point is before the `>`, not inside the value. This is ticket 10's "trailing slash inside an unquoted attribute" note, fixed for free. `<br / >` is still self-closing, with its insertion before the slash.
- Kept: HTML's `image` read as `img` outside SVG and MathML. SVG's own `image` stays `image`.

**The oracle:** `dist/` and `dist-worker/` built at `15a202a` and at `a4372d0`, diffed file by file, normalising only the random build ID. On the public build and on the owner's private build, each under the default state build and `PUBLIC_STATE_TRANSPORT=http`, there were 0 differences:

- public: 107 files in `dist/` (25 HTML pages, 42 JS files) and 3 in `dist-worker/`;
- private: 146 files in `dist/` (55 HTML pages, 52 JS files) and 3 in `dist-worker/`;
- client JS digests are identical on both sides of every pair.

The private builds used detached worktrees of the private copy at `be87131`, with everything outside `artifacts/` replaced from upstream at each commit. Those worktrees have been removed, and the private copy is clean and unchanged. As a finer check, the old and new readers gave identical tokens, kinds, names, depths, offsets and attributes included, for all 703,224 tokens on all 160 built pages of those four builds.

**Build time and peak memory:** warm `astro build`, interleaved after a warm-up, `15a202a` against the branch, median wall time with the mean in brackets.

| Build | Runs a side | Commit | Wall time before → after | Delta | Peak RSS median / max delta |
| --- | ---: | --- | --- | ---: | --- |
| Public | 5 | `a71e8eb` | 3,703 → 3,561 ms | −142 ms (−89 mean) | +1.5 / +9.0 MB |
| Public | 3 | `a4372d0` | 3,663 → 3,591 ms | −72 ms (−10 mean) | +15.1 / +14.2 MB |
| Private | 4 | `a71e8eb` | 12,062 → 11,676 ms | −386 ms (−424 mean) | +59.2 / +34.7 MB |
| Private | 4 | `a71e8eb` | 12,274 → 11,662 ms | −612 ms (−632 mean) | +34.2 / +44.0 MB |
| Private | 3 | `a4372d0` | 12,034 → 11,689 ms | −345 ms (−349 mean) | +48.7 / +3.2 MB |

`a71e8eb` is the fix before `image` was mapped back to `img`, a single string comparison per tag, and was amended into `a4372d0`.

- **Time:** the change uses none of ticket 10's remaining budget. It gives some back: about 0.1 s public and 0.35–0.6 s private.
- **Memory:** the RSS deltas are within run-to-run noise. The private before-runs alone span 931–1,001 MB. Measured alone in fresh processes, three passes over all 55 private pages, the readers peak at the same RSS (126 MB against 126–127 MB), and the new one is about 25% faster (408–440 ms against 550–624 ms).
- All of it is well within +0.5 s, +1.5 s and +200 MB.

**Validation:** full `scripts/heavy pnpm check` on this closing commit, 0 failures, `check.applicability: current`.

**Left undone:**

- The two `<html>` regexes ticket 10 left, `src/build-id.ts` and html-validate's cache key.
- A seam-1 assertion through a built page, until a build pass reads inside a form control.
- **Unresolved, for the owner:** whether a reader-level assertion at seam 1 is acceptable. The checklist allowed it, and `CODING_STANDARDS.md` asks for outside-caller assertions. It blocks nothing here.
