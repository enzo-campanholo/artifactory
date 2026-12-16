# 05: The probe checks the long cache on hashed files

Status: claimed
Blocked by: None (can start immediately)

**Problem:** [ticket 04](04-cache-hashed-files-for-a-year-only-when-they-exist.md) put a year-long `immutable` cache on hashed `/_astro/` files through a zone-level Cloudflare rule, outside the repo. Nothing checks it, so the rule could be removed or changed, or never added on a new deployer's zone, and nobody would notice.

**What to build:** `pnpm probe` (`scripts/probe.ts`) checks the long cache from outside, along with what it already checks. It already fetches the first public page's `/_astro/` files and expects them open.

- [ ] Each `/_astro/` file the probe fetches answers 200 with a `Cache-Control` holding `max-age=31536000` and `immutable`. Otherwise the probe fails on that path, printing what it expected and what it got, as its other lines do.
- [ ] A made-up missing hashed file under `/_astro/` answers 404 without `immutable`, so a missing file is never cached for a year. Otherwise the probe fails on that path.
- [ ] With nothing public, the `/_astro/` files sit behind Access and the probe can't see the header. That case passes as today, and the probe's output says the cache went unchecked.
- [ ] `tests/check`'s probe test emulates the zone rule in its stand-in, and holds negative cases: a 200 without the header fails, and a 404 with `immutable` fails.
- [ ] README's setup steps tell a new deployer to add the rule, with its expression and action as ticket 04 gives them, and say that the probe checks it.
- [ ] `docs/agents/test-seams.md` says what the probe now checks.
- [ ] The Worker, `wrangler.jsonc` and `public/_headers` are unchanged, and `pnpm check` takes no longer.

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
