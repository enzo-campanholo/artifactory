# 05: The probe checks the long cache on hashed files

Status: resolved
Blocked by: None (can start immediately)

**Problem:** [ticket 04](04-cache-hashed-files-for-a-year-only-when-they-exist.md) put a year-long `immutable` cache on hashed `/_astro/` files through a zone-level Cloudflare rule, outside the repo. Nothing checks it, so the rule could be removed or changed, or never added on a new deployer's zone, and nobody would notice.

**What to build:** `pnpm probe` (`scripts/probe.ts`) checks the long cache from outside, along with what it already checks. It already fetches the first public page's `/_astro/` files and expects them open.

- [x] Each `/_astro/` file the probe fetches answers 200 with a `Cache-Control` holding `max-age=31536000` and `immutable`. Otherwise the probe fails on that path, printing what it expected and what it got, as its other lines do.
- [x] A made-up missing hashed file under `/_astro/` answers 404 without `immutable`, so a missing file is never cached for a year. Otherwise the probe fails on that path.
- [x] With nothing public, the `/_astro/` files sit behind Access and the probe can't see the header. That case passes as today, and the probe's output says the cache went unchecked.
- [x] `tests/check`'s probe test emulates the zone rule in its stand-in, and holds negative cases: a 200 without the header fails, and a 404 with `immutable` fails.
- [x] README's setup steps tell a new deployer to add the rule, with its expression and action as ticket 04 gives them, and say that the probe checks it.
- [x] `docs/agents/test-seams.md` says what the probe now checks.
- [x] The Worker, `wrangler.jsonc` and `public/_headers` are unchanged, and `pnpm check` takes no longer.

## Comments

### 2026-12-16: approved

**Approved:** the owner agreed, in the orchestrator thread (`11d25e9d-4a87-4999-ba7d-33fecc521dca`) on 2026-12-16, to [ticket 04's](04-cache-hashed-files-for-a-year-only-when-they-exist.md) follow-up: make `pnpm probe` check the header. The owner confirmed that this work may change files outside `artifacts/`. Scope: `scripts/probe.ts`, its test and stand-in under `tests/check/`, `README.md`'s setup steps and `docs/agents/test-seams.md`. The live site already carries the rule, so the private copy's next deploy probe should pass.

### 2026-12-16: claimed

Owner: an implementation sub-agent of the orchestrator thread (`11d25e9d-4a87-4999-ba7d-33fecc521dca`); no delegated agents. Where: branch `t3/probe-long-cache`, from `main` at `6968d43`. Scope as [approved](#2026-12-16-approved).

### 2026-12-16: handoff

Owner: the implementation sub-agent above; delegated agents none.
Where: this worktree, `t3/probe-long-cache`, HEAD `e698505` plus this comment; not pushed.
Done: the probe's cache checks, the stand-in's zone rule and their tests (`5724124`), README and test-seams (`e698505`); `tests/check/probe.test.ts` passes, 17 tests; check scoped to that file, `unknown`.
Partial: none. Findings: none due.
Decisions: [approved](#2026-12-16-approved).
Running: none. Next: the full `pnpm check` on this commit, then close.

### 2026-12-16: resolved

Owner: the implementation sub-agent above; no delegated agents. Where: `t3/probe-long-cache`, not pushed or merged.

**Result:** `pnpm probe` checks the zone rule from outside. While anything is public, each `/_astro/` file the first public page names must answer 200 with noindex and a `Cache-Control` holding `max-age=31536000` and `immutable`, and a made-up missing file, `/_astro/missing.abc12345.js`, must answer 404 with noindex and no `immutable`. Each prints one line with what it expected and what it got, the header quoted as it came:

```text
ok  /_astro/page.Cd34.js: expected 200 with noindex and Cache-Control holding max-age=31536000 and immutable, got 200 with noindex and Cache-Control "public, max-age=31536000, immutable"
ok  /_astro/missing.abc12345.js: expected 404 with noindex and no immutable in Cache-Control, got 404 with noindex and Cache-Control "public, max-age=0, must-revalidate"
OFF /_astro/limites.Ab12.css: expected 200 with noindex and Cache-Control holding max-age=31536000 and immutable, got 200 with noindex and Cache-Control "public, max-age=0, must-revalidate"
OFF /_astro/missing.abc12345.js: expected 404 with noindex and no immutable in Cache-Control, got 404 with noindex and Cache-Control "public, max-age=31536000, immutable"
```

With nothing public, it asks no `/_astro/` path, passes as before and prints `The long cache on /_astro/ files went unchecked: with nothing public, they sit behind Access.` before its verdict.

**What changed in the existing output:** every line for a page, a redirect, the favicon or a closed path reads as before. The `/_astro/` file lines now name the cache on both sides, and the missing file adds a line, so the passing run's total goes from 12 paths to 13 (from 10 to 11 when the first public page names no file). The missing file's 404 is expected with noindex, as every open path is: `public/_headers`' `/*` rule reaches 404s too, as ticket 04 found under `wrangler dev`, and its live check found `x-robots-tag: noindex` on every path it asked.

**Tests:** the site stand-in emulates the zone rule (`zoneRule`, on by default), which replaces an answer's own `Cache-Control` on a 200 under `/_astro/`; a hashed file's own answer carries the asset server's `public, max-age=0, must-revalidate`. New cases: with the rule gone, both hashed files fail (one with the asset server's header, one with none), and a missing file's 404 with `immutable` fails. The existing cases keep their assertions, updated only for the lines and totals above. No new seam.

**Commits:** `5c9866c` claim, `5724124` the probe, stand-in and tests, `e698505` README and `docs/agents/test-seams.md`, `17be0bc` handoff, and this comment.

**Validation:** `tests/check/probe.test.ts`, 17 passed. The full `pnpm check` on `17be0bc`: 0 failures, 5 m 49 s, Vitest 299 s. The probe's test file takes 7.1 s against 6.7 s before, for its two new probe runs, on one of Vitest's two workers, which is within that run's noise. The Worker, `wrangler.jsonc` and `public/_headers` are unchanged.

**Not done:** the probe wasn't run against the deployed site; the orchestrator checks it there, as the brief says. README's new setup step 4 renumbers the steps after it, 4 to 7 becoming 5 to 8; nothing in the repo cites them by number.

### 2026-12-16: verified

Owner: the orchestrator; an independent reviewer, Claude Code Opus at high effort, read the branch and returned MERGE. It ran mutations of `scripts/probe.ts` in a scratch worktree: making the cache check always pass failed the two new cases, and dropping the missing-file check failed 14, but dropping the `max-age=31536000` requirement left all 17 passing, since both negative cases lacked `immutable`. The orchestrator added a case where a hashed file answers 200 with `public, max-age=3600, immutable` and fails, so a shorter cache with `immutable` can't pass. Nits left as they are: the 404 variant's `longCache: false` means only "no `immutable`", which its printed line says; the header is quoted without escaping.

**Live check:** the probe on this branch, run against the deployed site from outside, passed all 29 paths: the public sample's page, its redirects and the favicon open; its 19 `/_astro/` files each 200 with noindex and `public, max-age=31536000, immutable`; the made-up missing file 404 with noindex and `public, max-age=0, must-revalidate`; and the Library, the drafts page, the catalog and the Library API behind the Access login.
