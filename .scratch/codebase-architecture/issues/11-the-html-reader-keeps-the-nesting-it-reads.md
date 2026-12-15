# 11: The HTML reader keeps the nesting it reads

Status: ready-for-agent

Source: [ticket 10](10-one-reader-of-rendered-html-for-build-time-passes.md)'s 2026-12-15 verification comment.

**Problem:** `design-system/src/html-reader.ts` drives `htmlparser2`'s `Parser`, which closes some elements implicitly where HTML doesn't. It reports those closes as implied (`isImplied`). For example, for valid HTML like `<button><output>…</output></button>`:

- the reader puts the `output` beside the button instead of inside it;
- it drops the `</button>`.

The regex reader ticket 10 replaced got this nesting right. Nothing the site builds has this shape today, and ticket 10's oracle shows the built site unchanged. A future component with it would get wrong token depths, so question numbering and statement handling would go wrong without any check failing.

**What to build:** the reader reports the nesting the source text has, whatever elements it holds, and keeps its interface (`scanHtml`, `applyReplacements`, `tokensOf`). One way is to drive `htmlparser2`'s `Tokenizer` directly instead of its `Parser`, keeping the entity decoding and offsets.

- [ ] A seam-1 or unit assertion, red first, covering at least one element pair `htmlparser2` closes implicitly but HTML nests.
- [ ] The built site is byte-identical before and after, on the public build and on the owner's private build, as in ticket 10's oracle.
- [ ] Build time and peak memory, before and after, stay within ticket 10's thresholds.
- [ ] `pnpm check` passes on the closing commit, with `applicability: current`.

## Comments

### 2026-12-15: approved

**Approved:** fix it now, with the checklist above. The orchestrator recommended it, and the owner agreed in the orchestrator thread on 2026-12-15.
