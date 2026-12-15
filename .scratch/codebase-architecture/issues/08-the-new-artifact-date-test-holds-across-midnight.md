# 08: The new-artifact date test holds across midnight

Status: resolved
Blocked by: the faster-checks work in progress (the concurrent rewrite of `tests/check` and the test suites' structure); start once it has landed, on the test where it now lives.

Source: [the 2026-12-14 survey](../spec.md), stability item S7.

**Problem:** `tests/check/valid-artifacts.test.ts:1864` reads today's date in São Paulo, then runs `pnpm new`, which stamps the published date in São Paulo when it runs. "Scaffolds each artifact with a new ID, today's published date…" (`:2734-2755`) expects the date read first. A run that crosses midnight in São Paulo (03:00 UTC) between the two fails, though `pnpm new` is right.

**What to build:** the test accepts the date in São Paulo at any moment the `pnpm new` runs could have stamped it.

- [x] The expected date is read before and after the `pnpm new` runs, and the scaffold's published date must equal one of the two.
- [x] `pnpm check` passes.

## Comments

### 2026-12-14: handoff

Owner: the implementation sub-agent of T3 thread 11d25e9d-4a87-4999-ba7d-33fecc521dca; no delegated agents.
Where: upstream worktree `t3-2ad3111c-55e7025e744b66db`, branch `t3/build-failure-and-date-test-stability`, HEAD `7fc4570` before this comment.
Done: tickets 06 and 08 implemented with their tests shown red, then green; check none yet.
Partial: none. Findings: none.
Decisions: changes outside `artifacts/` approved by the owner for this work (brief from the thread above).
Running: none. Next: full `scripts/heavy pnpm check`, then close both tickets.

### 2026-12-14: resolved

**Result:** the test now lives in `tests/check/valid-artifacts.test.ts` ("a repo of valid artifacts, one renamed twice and back, and two just scaffolded by pnpm new" › "scaffolds each artifact with a new ID, today's published date…"). The `beforeAll` reads the day in São Paulo before and after the two `pnpm new` scaffolds, and the test requires each scaffold's `published` to equal one of the two (`toContainEqual`; `expect.toBeOneOf` returns `any`, which ESLint refuses in an object matcher). `pnpm new` is unchanged.

**Commit:** `7fbac26`.

**Red/green:** no clock can be set for the test and its `pnpm new` child processes (no libfaketime on this machine, and `pnpm new` takes no date), so the crossing was simulated with an uncommitted edit that moved the first read back one day, as a run crossing midnight sees it. The old test failed (expected `2026-12-13`, received `2026-12-14`); the new one passed with the same shift, and passes unshifted.

**Validation:** full `scripts/heavy pnpm check` passed on `fcc6435` (0 failures, `applicability: current`); the closing commit changes only this ticket and ticket 06.
