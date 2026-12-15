# 06: A build's failures survive another Astro command in the checkout

Status: claimed
Blocked by: the faster-checks work in progress (the concurrent rewrite of `scripts/check/**`, `scripts/heavy*`, `vitest.config.ts` and the test suites' structure); start once it has landed, and build on what it leaves.

Source: [the 2026-12-14 survey](../spec.md), stability item S3.

**Problem:** a build's failures reach the check through a file, `.build/failures.json` (`src/build-failures.ts`), which `scripts/check/steps/build.ts:21` reads once `astro build` exits. `startBuild` deletes that file on every `astro:config:setup` (`src/built-output.ts:50-53`), before the `command === "build"` branch, so `astro dev`, `astro check` and `astro sync` delete it too. `pnpm dev` doesn't take the heavy-command queue. Started in a checkout while that checkout's `pnpm build` or `pnpm check` is building, it wipes the failures reported so far: `whenClean` then writes the question manifest and stamps the build ID, `stopIfAny` lets the build exit 0, and the check can report a broken build as passing. Found by reading; not reproduced.

**What to build:** no other Astro command in the same checkout can clear or add to a running build's failure record.

- [ ] Only `astro build` starts a failure record, and a command that isn't a build never writes into one.
- [ ] Two builds in one checkout can't share a record, if the faster-checks work hasn't already made that impossible.
- [ ] Seam 1, if a deterministic test is possible (for example, an Astro command run against a fixture repo between a failing build's report and its end); otherwise the closing comment says why not.
- [ ] `pnpm check` passes.

## Comments

### 2026-12-14: handoff

Owner: the implementation sub-agent of T3 thread 11d25e9d-4a87-4999-ba7d-33fecc521dca; no delegated agents.
Where: upstream worktree `t3-2ad3111c-55e7025e744b66db`, branch `t3/build-failure-and-date-test-stability`, HEAD `7fc4570` before this comment.
Done: tickets 06 and 08 implemented with their tests shown red, then green; check none yet.
Partial: none. Findings: none.
Decisions: changes outside `artifacts/` approved by the owner for this work (brief from the thread above).
Running: none. Next: full `scripts/heavy pnpm check`, then close both tickets.
