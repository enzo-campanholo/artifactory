# 07: A test's stores stop listening when it ends

Status: needs-triage
Blocked by: the faster-checks work in progress (the concurrent rewrite of the test suites' structure).

Source: [the 2026-12-14 survey](../spec.md), stability item S6.

**Problem:** `keepFresh` (`design-system/src/state.ts:60-69`) adds focus, online, visibility and bfcache listeners to the window, and nothing removes them. A page has one store, so the page is fine. A test file under happy-dom keeps one window, so every store and every set of Library statuses an earlier test started keeps loading on each later test's events, and one with the device copy writes storage in the middle of that later test. A throwaway test on 2026-12-14 confirmed an earlier store still loads on a later visibility change. Every test passes today, but each new test adds listeners, and a slow transport in an earlier test could write into a later one.

**What to build, once triaged:** a store or a set of Library statuses a test started stops loading once that test ends.

- [ ] No test's store or statuses load on another test's events.
- [ ] `pnpm check` passes.

## Comments

### 2026-12-14: filed

**Unresolved:** the owner decides how a test ends a store. `CODING_STANDARDS.md` allows no option for a caller that doesn't exist yet, and tests use only the public interface. The options are:

1. a `stop()` on the store and the statuses, whose only caller is the tests' `afterEach`;
2. deepening candidate 3 in the spec (one loading lifecycle), which would give `stop()` a home but still no production caller;
3. each test file starting one page only, which reshapes `tests/store`.

This blocks only this ticket, and candidate 3's design.
