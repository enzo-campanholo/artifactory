# 06: A build's failures survive another Astro command in the checkout

Status: resolved
Blocked by: the faster-checks work in progress (the concurrent rewrite of `scripts/check/**`, `scripts/heavy*`, `vitest.config.ts` and the test suites' structure); start once it has landed, and build on what it leaves.

Source: [the 2026-12-14 survey](../spec.md), stability item S3.

**Problem:** a build's failures reach the check through a file, `.build/failures.json` (`src/build-failures.ts`), which `scripts/check/steps/build.ts:21` reads once `astro build` exits. `startBuild` deletes that file on every `astro:config:setup` (`src/built-output.ts:50-53`), before the `command === "build"` branch, so `astro dev`, `astro check` and `astro sync` delete it too. `pnpm dev` doesn't take the heavy-command queue. Started in a checkout while that checkout's `pnpm build` or `pnpm check` is building, it wipes the failures reported so far: `whenClean` then writes the question manifest and stamps the build ID, `stopIfAny` lets the build exit 0, and the check can report a broken build as passing. Found by reading; not reproduced.

**What to build:** no other Astro command in the same checkout can clear or add to a running build's failure record.

- [x] Only `astro build` starts a failure record, and a command that isn't a build never writes into one.
- [x] Two builds in one checkout can't share a record, if the faster-checks work hasn't already made that impossible.
- [x] Seam 1, if a deterministic test is possible (for example, an Astro command run against a fixture repo between a failing build's report and its end); otherwise the closing comment says why not.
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

**Result:** only `astro build` starts a failure record, and each build has its own. `built-output.ts`'s `astro:config:setup` calls `startBuild` for a build only; any other command (`astro dev`, `astro check`, `astro sync`) calls `keepFailuresToThisCommand` and returns, so it neither clears a record nor writes into one: its failures stay in memory for that command's own `stopIfAny`. A build names its record in `ARTIFACTORY_BUILD_FAILURES` (`src/build-failures.ts`), which the loader and `rich-content` read, since they run in another module graph. The check names a fresh one per build (`.build/failures-<uuid>.json`, passed through `runTool`'s new `env`), reads it after `astro build` exits and removes it. A build the check didn't start (`pnpm build`, `pnpm look`, `pnpm dev:worker`) names `.build/failures-<pid>.json` and removes it as its process exits. A non-build command clears the variable it may inherit, so the rule holds whatever its environment. `.build/failures.json` is gone.

**Two builds:** the faster-checks work didn't make this impossible: `pnpm dev:worker` and a direct `astro build` don't take the heavy-command queue, so they could overlap a queued build. Records are now per build (UUID for the check's, PID otherwise), so two builds can't share one.

**Commits:** `96f3879` (fix and test), `7fc4570` (`test-seams.md`).

**Tests (seam 1, deterministic):** `tests/check/reporting.test.ts`, "a build while another Astro command runs in its checkout". The fixture's `astro.config.ts` puts a pause integration before `builtOutput()`: at `astro:build:done`, after every page is generated and every failure reported but before the build decides, it waits for a signal file, so `astro sync` runs at a fixed point inside the build. Before the fix both failed: "keeps another command's failures out of the build" (a passing build, while a sync reports a missing `subject` in an artifact added and removed around it) exited 1, with the sync's failure in its record; "keeps the build's failures when another command runs after them" (a Temml failure) exited 0 and wrote `dist-worker/build-id.json`, the sync having wiped the record. Both pass after it.

**Cache keys:** no file added or moved; the edited files are already inputs of the steps that read them, and the check's record lives under the ignored `.build/`, which no step hashes.

**Validation:** full `scripts/heavy pnpm check` passed on `fcc6435` (0 failures, `applicability: current`); the closing commit changes only this ticket and ticket 08.
