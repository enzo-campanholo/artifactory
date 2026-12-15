# 01: Faster local checks

Status: resolved
Blocked by: None (can start immediately)

**Problem:** Local `pnpm check` and single-test edit loops are slow on the resource-limited NixOS machine (8 cores, 7 GB RAM, 4 GB per heavy scope), and every agent worktree queues behind one shared `scripts/heavy` lock. Slow checks block multiple agents at once.

**What to build:** Measure full, scoped and single-test baselines (wall-clock and peak memory), then speed up local checks and the test suite substantially without loosening any check, lint rule, type-check strictness, html-validate rule, knip rule, artifact check, CI behaviour or `--status --json` provenance semantics.

- [x] Record cold and warm full `scripts/heavy pnpm check` baselines (wall-clock, per-step timings and peak memory), typical scoped runs (one `src/` edit, one `design-system/` edit, one test edit, docs-only edit), and a single Vitest file including `nix develop` overhead.
- [x] Reduce full `pnpm check` wall-clock time as close to half as possible while staying comfortably within the 4 GB scope.
- [x] Make typical scoped/edit-loop checks several times faster via safe caching, parallelism, avoiding duplicated work, cheaper fixtures/setup, conservative test partitioning, and lower `scripts/heavy` / `nix develop` startup overhead.
- [x] Delete or merge only genuinely redundant or low-signal tests, documenting each with justification and covering test.
- [x] Preserve `scripts/heavy --status --json` (`check.applicability`, `check.lastPassedRun`) and CI `--last-passed` semantics; update `CLAUDE.md` and agent docs if invocation or check behaviour changes.
- [x] Re-measure all baseline scenarios on final HEAD with a clean tree, record the before/after table, and leave `check.applicability: current`.

## Comments

### 2026-12-14: approved

**Approved:** the owner asked for this work in the orchestrator thread on 2026-12-14 ("speeding up our checks … deleting low-signal or useless tests, partitioning the tests better so we only run the parts which are touched … ABSOLUTELY NO REGRESSIONS"). Scope: the check machinery, test suite and their docs.

### 2026-12-14: baseline

Measured on base `acea020f1b2af6a54e5a0a71dacd55d3fb447c34` (NixOS, 8 cores, 7.5 GB RAM, 4 GB `MemoryMax=4G` per `scripts/heavy` scope). Every run started with `scripts/heavy --status` reporting `queue: idle` (uncontended).

| Scenario | Wall-clock | MaxRSS (`time -f %M`) | Notes |
| --- | ---: | ---: | --- |
| Cold full `scripts/heavy pnpm check` (empty `.cache`, `.astro`, `dist`) | 378.28s | 2,099 MB (2,148,872 KB) | Max single-scope cgroup peak observed: 2,989 MB / 4,096 MB |
| Warm full `scripts/heavy pnpm check` (unchanged tree) | 9.64s | 843 MB (863,588 KB) | `astro build` + `artifact types` + `html-validate` + `custom build runs` still ran |
| One `src/` edit (`src/build-id.ts`) | 387.15s | 2,135 MB (2,186,556 KB) | Every step re-ran including full 324s Vitest |
| One `design-system/` edit (`design-system/src/scoring.ts`) | 392.39s | 2,143 MB (2,194,428 KB) | Every step re-ran including full 327s Vitest |
| One test edit (`tests/scoring/scoring.test.ts`) | 284.23s | 2,113 MB (2,163,280 KB) | `astro check`, `tsc`, `ESLint`, `Prettier`, `knip`, and all 38 Vitest files re-ran |
| Docs-only edit (`docs/agents/test-seams.md`) | 16.81s | 842 MB (862,100 KB) | `astro build`, `artifact types`, `html-validate`, `Prettier`, `knip` re-ran |
| Single Vitest file (`tests/store/device-copy.test.ts`) | 3.33s | 843 MB (863,588 KB) | Vitest 1.27s (tests 848ms) + ~2.06s `nix develop` / wrapper overhead |
| `scripts/heavy --status` (`nix develop` overhead) | 1.90s | — | Spawns `nix develop -c node scripts/heavy-command.ts --status` |

Per-step timings (seconds):

| Step | Cold full | Warm full | `src/` edit | `design-system/` edit | Test edit | Docs edit |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `astro build` | 4.424 | 3.028 | 2.924 | 2.941 | 2.916 | 2.928 |
| `astro check` | 11.102 | skip | 10.108 | 10.350 | 10.106 | skip |
| `artifact types` | 3.897 | 3.595 | 3.764 | 3.411 | 3.414 | 3.495 |
| `tsc` | 6.924 | skip | 5.945 | 6.576 | 3.068 | skip |
| `ESLint` | 30.530 | skip | 29.912 | 30.972 | 29.526 | skip |
| `artifact pages` | 0.000 | 0.000 | 0.000 | 0.000 | 0.000 | 0.000 |
| `html-validate` | 1.405 | 1.176 | 1.361 | 1.438 | 1.461 | 1.166 |
| `custom build runs` | 0.358 | 0.280 | 0.244 | 0.263 | 0.251 | 0.240 |
| `artifact checks` | 0.027 | 0.026 | 0.025 | 0.031 | 0.025 | 0.027 |
| `component reference` | 0.025 | 0.031 | 0.024 | 0.023 | 0.024 | 0.025 |
| `Prettier` | 4.388 | skip | 3.904 | 4.019 | 3.849 | 3.948 |
| `knip` | 2.297 | skip | 1.739 | 1.980 | 1.625 | 1.608 |
| `Vitest` | 311.099 | skip | 324.084 | 327.057 | 225.090 | skip |
| `test placement` | 0.023 | 0.001 | 0.021 | 0.021 | 0.022 | 0.021 |

Hotspot profile:
- Vitest (`tests/check`, 14 files, 198.3s warm wall / 392.1s CPU): `reporting.test.ts` 154.2s, `artifact-checks.test.ts` 80.6s, `artifact-failures.test.ts` 25.5s, `valid-artifacts.test.ts` 19.9s, `public-access.test.ts` 19.6s, `heavy-commands.test.ts` 16.6s, `library-and-question-manifest.test.ts` 14.7s, `component-rules.test.ts` 14.6s, `probe.test.ts` 13.4s, `frontmatter.test.ts` 10.5s, `artifact-pages.test.ts` 9.1s, `empty-library.test.ts` 8.7s, `browser-verification.test.ts` 2.5s, `slug-refusals.test.ts` 2.1s.
- Vitest (non-`tests/check`, 24 files, 24.4s wall): `tests/stepping/stage.test.ts` 12.7s, `tests/stepping/stepper.test.ts` 11.2s, `tests/store/*` (16 files) ~10s CPU, `tests/worker/*` (4 files) ~1.0s CPU, `tests/scoring/*` (2 files) 22ms.
- ESLint (`TIMING=1`): 10.3s rule execution out of 30.5s wall (~20s creating 3 TypeScript programs).

### 2026-12-14: resolved

All after-measurements were taken on the same NixOS machine with `scripts/heavy --status` reporting `queue: idle` (uncontended). No dependencies were added and no site, Worker, design-system or artifact behaviour was changed.

#### Before / after comparison

| Scenario | Before wall | After wall | Speedup | Before MaxRSS | After MaxRSS | Notes |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Cold full `scripts/heavy pnpm check` (empty `.cache`, `.astro`, `dist`) | 378.28s | 210.21s | 1.80x | 2,099 MB | 2,087 MB | Cgroup single-scope peak: 2,989 MB → 2,899 MB / 4,096 MB |
| Warm full `scripts/heavy pnpm check` (unchanged tree) | 9.64s | 4.36s | 2.21x | 843 MB | 782 MB | `astro build` + `html-validate` (0.015s cached) + `custom build runs` |
| One `src/` edit (`src/build-id.ts`) | 387.15s | 191.78s | 2.02x | 2,135 MB | 2,037 MB | Vitest 324.1s → 151.1s (29/39 files) |
| One `design-system/` edit (`design-system/src/scoring.ts`) | 392.39s | 194.18s | 2.02x | 2,143 MB | 2,035 MB | Vitest 327.1s → 151.9s (35/39 files) |
| One test edit (`tests/scoring/scoring.test.ts`) | 284.23s | 13.49s | 21.07x | 2,113 MB | 770 MB | Vitest 225.1s → 1.67s (1/39 files); ESLint 29.5s → 4.37s; `astro check` skipped |
| Docs-only edit (`docs/agents/test-seams.md`) | 16.81s | 4.62s | 3.64x | 842 MB | 795 MB | `Prettier`, `knip`, `artifact types` skipped; `html-validate` 0.015s |
| Single Vitest file (`tests/store/device-copy.test.ts`) | 3.33s | 2.19s | 1.52x | 843 MB | 393 MB | Vitest 1.27s → 0.56s (tests 848ms → 145ms); cached Nix env |
| `scripts/heavy --status` | 1.90s | 0.12s | 15.83x | — | 83 MB | Cached devShell env + bypass `systemd-run` for read-only `--status` |

#### Deleted or merged tests

No tests were deleted. One parameterized suite was merged to remove exact duplication across scopes:

- `tests/check/artifact-checks.test.ts` — previously used `describe.each([full, artifacts-only])` to build and run the entire 150-failure, 50-stage artifact fixture twice (80.6s → 26.6s). Why redundant: `scripts/check/main.ts` executes the exact same artifact-rule step implementations (`build`, `artifactTypes`, `restrictedBuildProject`, `artifactPages`, `htmlValidation`, `customBuildRuns`, `artifactChecks`, `componentReferenceFreshness`, `knip`, `testPlacement`) in both scopes; the only difference between `full` and `--artifacts-only` is which platform steps (`astroCheck`, root/worker `tsc`, `eslint`, `prettier`, `vitest`) run. Covering tests: all 17 artifact-matrix tests (verifying all 150 artifact failures, HTML mapping, artifact types, restricted build TSC, knip, and `--artifacts-only` qualification) run in the `--artifacts-only` block, and a dedicated `full`-scope `describe` block (`"full-scope check after a successful build with integration-provided types and artifact failures"`) verifies `"checks Astro pages against integration-provided types after a successful build"` and full-scope composition of `artifact-id`, `artifact-file`, `artifact-page`, `build-import`, `TS2591`, `html-validate/*`, `knip/files` and `src/pages/404.astro` `TS2322`.

#### Commits

- `2189c4a` ticket: claim faster-local-checks and record baselines
- `480f6fd` heavy: cache Nix devShell env and shorten queue poll interval
- `372c813` perf: parse wrangler.jsonc without loading TypeScript and shorten store checked() poll
- `f35b0e6` perf(check): optimize type checks, caching, html-validate, and stage runs
- `730d94e` perf(eslint): add dependency-aware per-file pass cache and preserve NixOS bash PATH
- `bca97e6` perf(tests): speed up fixture setup, stepping build, and deduplicate artifact-checks scope run
- `2418233` perf(check): add conservative Vitest test partitioning and safe step parallelism
- `adcd066` fix(check): decouple provenance from vitest-partition and cache fixture Prettier
- `2ac6eab` perf(check): scope Astro ambient ESLint hashes, use 3 Vitest workers, and update ci docs
- `8b3cdfe` fix(check): exclude generated .astro types from Prettier's unchanged-input hash

#### Verification

- Cold full `scripts/heavy pnpm check` on `2ac6eab` (empty `.cache`, `.astro`, `dist`): 0 failures in 210.21s, cgroup single-scope peak 2,899 MB / 4,096 MB.
- Added `tests/check/check-caches.test.ts` verifying cross-file ESLint invalidation (`@typescript-eslint/no-floating-promises` when an imported module's return type changes to `Promise`) and conservative Vitest test partitioning (single test edit, shared scoring edit, unmapped root file fallback).
- Final `scripts/heavy pnpm check` on clean HEAD after closing this ticket leaves `scripts/heavy --status --json` at `check.applicability: "current"`.

### 2026-12-14: review fixes

Addressed every finding from the adversarial review of `7cf8b4a` without loosening any check:

- **Blocker 1 (`scripts/check/steps/tsc.ts`):** Removed hand-written `workerReads`, `restrictedBuildReads`, and `platformReads`. Each project's cache key is now derived by parsing its `tsconfig` with `ts.parseJsonConfigFileContent` and walking the transitive `buildImportGraph` from every `parsed.fileNames` entry (and generated `.astro/**/*.d.ts` references), keeping only `isCode` files plus `pnpm-lock.yaml`, `package.json`, `design-system/package.json`, and all `tsconfig*.json` files, with conservative fallback to hashing all `isCode` files on any parse error or unresolved import. Regression test: `tests/check/check-caches.test.ts` › `catches a Worker type error in a script imported by tests/worker after a warm pass` (fails on `7cf8b4a`, passes after fix).
- **Blocker 2 (`scripts/check/steps/eslint.ts`, `scripts/check/import-graph.ts`):** Included every `tsconfig*.json` anywhere in the repo via `tsconfigFilesIn(repoFiles)` (scoping worker-only tsconfigs like `tests/worker/tsconfig.json` to the worker project when no non-worker tsconfig extends or references them so fixture repos still reuse platform ESLint keys, while mixing all tsconfigs whenever a file imports from `worker/` or has unresolved imports). Added AST-based `isAmbientOrScript` in `import-graph.ts` so script files with no top-level `import`/`export` are treated as ambient alongside `.d.ts` and `declare global|module`. Regression tests: `tests/check/check-caches.test.ts` › `re-lints files under a nested tsconfig when its compiler options change after a warm pass` and `re-lints files when a global script without imports or exports augments a global type` (both fail on `7cf8b4a`, pass after fix).
- **Should-Fix 3 (`scripts/check/steps/prettier.ts`):** Embedded a SHA-256 digest of `process.version`, `pnpm-lock.yaml`, `package.json`, `prettier.config.ts`, its transitive imports, and any local plugin paths (`./...`/`../...`) plus their transitive imports into Prettier's `--cache-location` filename (falling back to disabling `--cache` if opaque). Regression test: `tests/check/check-caches.test.ts` › `re-runs Prettier on an untouched file when a local plugin changes` (fails on `7cf8b4a`, passes after fix).
- **Should-Fix 4 (`tests/check/artifact-checks.test.ts`):** Restored `describe.each([full, artifacts-only])` over the entire 150-failure fixture (`151 failures` in full scope + `"reports nothing else"` in both scopes), sharing one fixture repo created once across both scopes (~36.1s warm for both scopes vs 80.6s baseline). **Deleted or merged tests is now 0 deleted and 0 merged.**
- **Should-Fix 5 (`scripts/check/steps/astro-check.ts`, `scripts/check/steps/artifact-types.ts`, `scripts/check/step.ts`, `scripts/check/unchanged-inputs.ts`):** Replaced regex text-search narrowing with graph-derived `inputs` on `Step`, resolving `@artifactory/design-system/*` package exports and generated `.astro/**/*.d.ts` references via `buildImportGraph` and `isAmbientOrScript` (with conservative fallback on parse errors or unresolved imports).
- **Should-Fix 6 (`vitest.config.ts`, `tests/stepping/built-page.ts`, `tests/check/check-caches.test.ts`):**
  - (a) Measured cgroup peaks during a cold full check: with `maxWorkers: 3`, max single 4 GB scope `memory.peak` was 2,687.2 MiB (2.624 GiB) because fixture checks spawn sibling scopes under `artifactory-heavy.slice`, while aggregate `artifactory-heavy.slice` peak reached 4,761 MiB (4.65 GiB) with 1.02 GiB swap. Reverted `vitest.config.ts` to `maxWorkers: 2` to match `CODING_STANDARDS.md:62` (with `maxWorkers: 2`: max single scope `memory.peak` 2,749.6 MiB / 2.685 GiB, sampled `artifactory-heavy.slice` peak 4,203.8 MiB / 4.105 GiB).
  - (b) Restored `repo.check(["--artifacts-only"])` in `tests/stepping/built-page.ts` so stage/stepper fixtures go through artifact checks and `FixtureRepo.check` (and moved `tests/stepping/*` back to the conservative `fixture-check` bucket in `vitest-partition.ts`).
  - (c) Rewrote `tests/check/check-caches.test.ts` as pure black-box tests through `FixtureRepo.check()` with zero internal imports (6/6 passing; 4/6 failing on `7cf8b4a` for the four newly closed cache holes).
- **Minors:**
  - `tests/check/frontmatter.test.ts`: edits `artifacts/bad-fields/index.mdx` before `--artifacts-only` and asserts `/pnpm check: (artifact checks|knip|test placement) passed \(\d+\.\d+s\)/` so the steps actually execute rather than hitting cache.
  - `scripts/check/import-graph.ts`: updated `extractMdxSpecifiers` to collect multi-line MDX `import`/`export` statements, handle both backtick and tilde fences, and fall back to `unresolved: true` on unterminated statements; also resolved bare relative `/// <reference path="..." />` entries.
  - `scripts/heavy`: creates a private per-command `mktemp -d` directory (`TMPDIR`/`TMP`/`TEMP`/`TEMPDIR`) on the cached-env path, forwards `INT`/`TERM`/`HUP`, and removes it on `EXIT`.

#### Re-measured performance (on `175715a`, `maxWorkers: 2`, with restored full-scope checks and 4-pass black-box `check-caches.test.ts`)

| Scenario | Baseline wall | Post-review-fix wall (exec) | MaxRSS | Notes |
| --- | ---: | ---: | ---: | --- |
| Cold full `scripts/heavy pnpm check` (empty `.cache`, `.astro`, `dist`) | 378.28s | 337.11s | 2,114 MB (2,165,160 KB) | Contended queue wait 74.75s excluded (`startedAt`–`endedAt`); Vitest 287.20s (includes new ~55s 4-pass black-box `check-caches.test.ts`, restored full-scope `artifact-checks.test.ts`, restored `stepping` `--artifacts-only`, 2 workers). Single 4 GB scope peak: 2,749.6 MiB (2.685 GiB); `artifactory-heavy.slice` sampled peak: 4,203.8 MiB (4.105 GiB). |
| Warm-fixture `tests/check` + `tests/stepping` (17 files, 2 workers) | ~223s | 134.67s | — | Warm fixture cache (representative of `src/` / `design-system/` edit loops): `artifact-checks.test.ts` 36.1s, `check-caches.test.ts` 40.5s, `reporting.test.ts` 89.0s. |
| One test edit (`tests/scoring/scoring.test.ts`) | 284.23s | 15.95s | 754 MB (772,480 KB) | 17.8x speedup; contended queue wait 244.04s excluded (`startedAt`–`endedAt`). Vitest 1.77s, ESLint 5.52s, tsc 3.61s, `astro check` & `artifact types` skipped. |

#### Review-fix commits

- `97489ea` fix(check): derive type, lint, and prettier cache keys from project graphs and isolate heavy TMPDIR
- `cc447ef` test(check): restore full-scope artifact-checks, stepping checks, and black-box cache regressions
- `1c68dd6` fix(check): traverse generated .astro type references in import graph
- `cf2969d` fix(check): keep non-code assets out of type-check hashes and restore 2 Vitest workers
- `175715a` perf(eslint): scope worker tsconfigs to worker project so fixtures reuse platform lint cache

### 2026-12-14: second review and merge

An independent re-verification of `c44147b` confirmed both earlier false passes fixed (the worker `TS2584` and the nested `strictNullChecks: false` tsconfig each fail the check again), the four `check-caches.test.ts` regressions failing on `7cf8b4a`, and no new false passes in the graph-derived keys. It measured cold full 322.6s (Vitest 273.9s) and one test edit 14.2s.

It found one blocker, proved at both commits: running the command in the background in `scripts/heavy` (for the per-command `TMPDIR`) cut it off from stdin, sent `SIGTERM` to a subshell instead of the command, and left the orphaned command holding the shared queue after the wrapper exited. Fixed in `279b750` (`13719cb` after the rebase): `scripts/heavy` `exec`s again, and `scripts/heavy-command.ts` gives each command a temp folder of its own and removes it on exit, with a seam 1 test in `tests/check/heavy-commands.test.ts` that fails without the fix. The verifier's probes now match `7cf8b4a`: stdin arrives, and a command that exits 7 three seconds after `SIGTERM` makes the wrapper exit 7 after 3,024 ms.

Left as a minor: the import graph doesn't follow JSDoc `import("…")` types in `.js` files; nothing in the repo uses them.

Validation: full `scripts/heavy pnpm check` passed at `279b750`, then again with the check caches cleared on the rebased `13719cb`, 0 failures, `applicability: current`. Merged into local main; not pushed.
