# 02: Faster CI

Status: claimed
Blocked by: None

**Problem:** a CI run after a platform change takes 6 to 9 minutes here and up to 15 in a private copy, whose runners have two CPUs instead of four. Nearly all of it is Vitest, which is limited by CPU: on one runner, four workers instead of two save at most a fifth, and the longer files wait for each other's full-scope checks. An artifact push spends most of its time on ESLint and the type checks, though no platform file changed.

**What to build:** the same checks, sooner. No test, rule or assertion removed, skipped or loosened, no paid runner, and nothing deployed before everything has passed.

- [x] The tests run beside the check, split over three machines, every file in exactly one shard.
- [x] A deploy still waits for the check and every test, and ships the build the check made.
- [x] An artifact push reuses the lint and type-check passes of the last green run; a platform change runs every step from scratch.
- [x] `pnpm check --without-vitest` never counts as local evidence.
- [ ] The first deploy through the new `Deploy` job, watched in a private copy.

## Comments

### 2026-12-24: approved

**Approved:** the owner asked for significantly faster CI, tests and verification in all their projects, this one included, on 2026-12-24 ("don't do weird stuff or cheat"). Scope: the workflow, the check's scripts, the tests' layout and their docs. Merging is the owner's.

### 2026-12-24: measured

GitHub's `ubuntu-24.04` runners for a public repo (four CPUs). Runners differ by up to half, so compare ranges.

| Push | Before | After |
| --- | --- | --- |
| Platform change, whole run | 339 s, 525 s, 548 s | 196 s, 204 s, 204 s |
| Artifact only, whole run | not measured here; 125 s to 284 s in a private copy, deploy included | 32 s, no deploy |

- Before, 603 tests passed and 24 were skipped (the browser acceptance, which runs only when asked for). After: 604 passed and 24 skipped over the three shards, the new one covering `--without-vitest`.
- One runner, Vitest alone: 370 s with two workers, 291 s with four, 388 s with four and two full-scope checks at once, 322 s with four and four. More workers don't pay for the memory; more machines do.
- `check evidence for a working tree` moved from `reporting.test.ts` to `check-evidence.test.ts`, unchanged, so the two can run on different machines. It is now the longest file, about 160 s, and sets how long a platform run takes.

**Review:** an independent review of the diff found no way for untested code to deploy or for a test to go missing. Three points were taken: knip now runs again when code under `.scratch/` changes, since it reads those files; the build is kept 7 days rather than 1, so a failed deploy can be rerun by itself; and the artifact skill says how to read the log when several jobs fail.

**What it costs a private copy:** its minutes are billed, rounded up per job. A platform push bills six jobs instead of one, each with about half a minute of setup, so it costs more minutes than before for a shorter wait; how many more isn't measured. An artifact push bills one more minute, for `Plan the tests`, less what the check now saves.

**The `Deploy` job** was rehearsed on a throwaway branch with every outside call replaced (run 51677037338): it started once the check and the three shards had passed, unpacked the same 110 files the check built (equal SHA-256 over all of them), and `wrangler deploy --dry-run` accepted them. A real deploy through it is still to be seen, as this repo doesn't deploy.
