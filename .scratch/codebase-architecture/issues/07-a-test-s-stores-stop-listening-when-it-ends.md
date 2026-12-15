# 07: A test's stores stop listening when it ends

Status: resolved
Blocked by: None (the faster-checks work has landed)

Source: [the 2026-12-14 survey](../spec.md), stability item S6.

**Problem:** `keepFresh` (`design-system/src/state.ts:60-69`) adds focus, online, visibility and bfcache listeners to the window, and nothing removes them. A page has one store, so the page is fine. A test file under happy-dom keeps one window, so every store and every set of Library statuses an earlier test started keeps loading on each later test's events, and one with the device copy writes storage in the middle of that later test. A throwaway test on 2026-12-14 confirmed an earlier store still loads on a later visibility change. Every test passes today, but each new test adds listeners, and a slow transport in an earlier test could write into a later one.

**What to build, once triaged:** a store or a set of Library statuses a test started stops loading once that test ends.

- [x] No test's store or statuses load on another test's events.
- [x] `pnpm check` passes.

## Comments

### 2026-12-14: filed

**Unresolved:** the owner decides how a test ends a store. `CODING_STANDARDS.md` allows no option for a caller that doesn't exist yet, and tests use only the public interface. The options are:

1. a `stop()` on the store and the statuses, whose only caller is the tests' `afterEach`;
2. deepening candidate 3 in the spec (one loading lifecycle), which would give `stop()` a home but still no production caller;
3. each test file starting one page only, which reshapes `tests/store`.

This blocks only this ticket, and candidate 3's design.

### 2026-12-15: triaged

**Approved:** the owner, relayed through another T3 thread, left the choice to the orchestrator. None of the three options, first: end a test's stores on the tests' side. `keepFresh` and the Library statuses add their listeners to the global `window` when they start, so a test that starts each page on a fresh happy-dom window (a helper in `tests/store` that installs a new `Window` and its `document`, `localStorage` and the other globals the page reads, before each test, and closes the old one after) leaves earlier stores listening only to a window no later test touches. No production code changes, and tests still use only the public interface.

If a fresh window can't be installed cleanly under Vitest's happy-dom environment, fall back to option 1 (`stop()` on the store and the statuses, called only by the tests' `afterEach`) and record why in the closing comment. Options 2 and 3 are out: 2 still has no production caller, and 3 multiplies the files on a machine where each file costs a worker's start-up.

Checklist addition:

- [x] A test that starts a store, then a later test that fires `visibilitychange`, shows the earlier store doesn't load; it fails before the change.

### 2026-12-15: resolved

**Result:** the approved approach, with no production change. Each test in `tests/store` now runs on a happy-dom page of its own, closed when the test ends, so a store or Library statuses an earlier test started listen only to a window no later test touches.

- `tests/store/page-per-test.ts`, the store project's setup file in `vitest.config.ts`, installs a page for the file's imports, then before each test closes the current page and installs a new one through Vitest's own happy-dom setup and teardown (`document`, `localStorage`, `customElements`, the window's listeners and every other global the environment sets), and after each test closes it. The design system's elements define themselves once at import, so the file keeps each definition and defines it again on every new page.
- Every file in `tests/store` now runs in node, as the rendering files already did: Vitest's happy-dom environment keeps one window per file, and its setup, run a second time over that window, leaves every global the window already set (`document` and `customElements` included) pointing at the old one. So the `@vitest-environment happy-dom` lines are gone, and `rendered-question.ts` no longer installs its own page.
- knip doesn't read `setupFiles` inside `getViteConfig()`, so `knip.ts` lists the setup file as a Vitest entry.
- `docs/agents/test-seams.md` › seam 3 describes the new setup.

**Test:** `store.test.ts` › "a store and Library statuses a test started stop loading once that test ends": one test starts a store and Library statuses over transports that count their loads, and a later test fires `visibilitychange` and a persisted `pageshow`. Before the change it failed with 4 loads where 2 were expected (each loaded again on the later test's return to the tab); after it, it passes.

**Cost:** `tests/store` (239 tests, `vitest run --project store`), Vitest's reported duration: before 7.31, 7.55, 7.44 and 7.65 s; after 7.90, 7.92 and 8.05 s, about 0.45 s (6%) more. Installing and closing a page costs about 2.5 ms per test (1.2 ms to build the window, 1.3 ms for happy-dom's abort on close), and Vitest's per-file environment time moved into the setup file.

**Validation:** full `pnpm check` on the final HEAD of `t3/test-stores-stop-listening`.

**Not done:** no review was run in this session; the orchestrator that delegated the ticket receives the result.

### 2026-12-15: review fix, the setup file in the check's cache keys

The orchestrator's review found that the check's Vitest cache keys follow only what each test imports, and no test imports `tests/store/page-per-test.ts`, so a change to the setup file alone let `pnpm check` pass the store tests from cache. Proved with a new case in `tests/check/check-caches.test.ts`, "re-runs the store tests when only their project's setup file changes", which fails without the fix (the check exits 0). Fixed in `scripts/check/vitest-partition.ts`: code under `tests/` that no test imports can only be loaded by the Vitest config, so it now invalidates every test. On this repo that is the setup file and `tests/worker/env.d.ts`, neither edited often.
