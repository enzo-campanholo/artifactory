# 01: Faster local checks

Status: claimed
Blocked by: None (can start immediately)

**Problem:** Local `pnpm check` and single-test edit loops are slow on the resource-limited NixOS machine (8 cores, 7 GB RAM, 4 GB per heavy scope), and every agent worktree queues behind one shared `scripts/heavy` lock. Slow checks block multiple agents at once.

**What to build:** Measure full, scoped and single-test baselines (wall-clock and peak memory), then speed up local checks and the test suite substantially without loosening any check, lint rule, type-check strictness, html-validate rule, knip rule, artifact check, CI behaviour or `--status --json` provenance semantics.

- [x] Record cold and warm full `scripts/heavy pnpm check` baselines (wall-clock, per-step timings and peak memory), typical scoped runs (one `src/` edit, one `design-system/` edit, one test edit, docs-only edit), and a single Vitest file including `nix develop` overhead.
- [ ] Reduce full `pnpm check` wall-clock time as close to half as possible while staying comfortably within the 4 GB scope.
- [ ] Make typical scoped/edit-loop checks several times faster via safe caching, parallelism, avoiding duplicated work, cheaper fixtures/setup, conservative test partitioning, and lower `scripts/heavy` / `nix develop` startup overhead.
- [ ] Delete or merge only genuinely redundant or low-signal tests, documenting each with justification and covering test.
- [ ] Preserve `scripts/heavy --status --json` (`check.applicability`, `check.lastPassedRun`) and CI `--last-passed` semantics; update `CLAUDE.md` and agent docs if invocation or check behaviour changes.
- [ ] Re-measure all baseline scenarios on final HEAD with a clean tree, record the before/after table, and leave `check.applicability: current`.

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
