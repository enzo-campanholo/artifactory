# 03: One module for the device copy

Status: resolved
Blocked by: 02

Source: [the 2026-12-14 survey](../spec.md), deepening candidate 1 (Strong).

**Problem:** the device copy's rules live in seven places. `design-system/src/state.ts` holds `keptKey`, `keeping`, `forgetKeptState`, `keptAttempts` and `keptTransport`; `library-statuses.ts` holds `keptSummariesKey` and `keptLibraryTransport`; `owner-mark.ts` leaves the owner mark; `ThemeHead.astro` reads it; and `library-row-statuses-paint.js` and `library-revisit-paint.js` read the Library's statuses from it. What is kept, the reserved `artifactory:` prefix that signing out clears, the owner mark's place outside that prefix, and the order of writes (ticket 02) are each known in more than one module.

**What to build:** one module owns the device copy and the owner mark: every storage key, what each load and save writes, what signing out forgets, and the order ticket 02 fixed. The store and the Library statuses use its interface instead of the decorators and key helpers they import today. The inline paint scripts stay inline classic scripts and keep getting their key from the layout. The code keeps calling it kept state (`kept…`), as `GLOSSARY.md` › Device copy says.

- [x] No behaviour changes: every test in `tests/store` passes, rewritten only where it imported an export that became internal.
- [x] The tests of the device copy and the owner mark (`device-copy.test.ts`, `owner-mark.test.ts`, and the device-copy cases in `library-statuses.test.ts`) cross the new module's interface, as callers do.
- [x] Exports that only the module itself uses are gone, and knip passes.
- [x] `pnpm check` passes.

Seam 3 owns the device copy and the owner mark; no new seam. Read ticket 02's closing comment for anything it found about two tabs.

## Comments

### 2026-12-14: from ticket 02

Ticket 02 put the ordering in `keptTransport` (`design-system/src/state.ts`): each load on its way collects the answers that saves through the same transport confirm for its artifact, and adds them back to the attempts it keeps. Move it with the rest. The two-tab race it leaves, and a fix that would cover it, are in ticket 02's closing comment; that fix changes behaviour, so it stays out of this ticket.

### 2026-12-14: resolved

**Result:** `design-system/src/kept-state.ts` (exported as `@artifactory/design-system/kept-state`) owns the device copy and the owner mark: the reserved `artifactory:` prefix and every key under it, the owner mark's key outside it, what each load and save keeps, ticket 02's order of a load against the saves made while it was on its way, what signing out forgets, and that storage failures keep nothing. Its interface is `keptTransport`, `keptLibraryTransport`, `keptAttempts` (what a page starts from), `keptSummariesKey` (which `LibraryLayout` hands the two inline paint scripts, still classic inline scripts) and `ownerMarkKey` (which `ThemeHead` reads). `keptKey`, `keeping`, `forgetKeptState` and `markOwner` are internal now; `owner-mark.ts` is gone, and `state.ts` and `library-statuses.ts` hold no kept-state code. The answer merge the store and the device copy both use (`addToAttempts`: one answer per question per attempt) moved to `saved-state.ts`, beside the types it works on. Every key's value is unchanged, so copies already on devices keep working.

**Commits:** `2f7db4a` (Keep the device copy and the owner mark in one module).

**Tests:** no test added, changed in behaviour or removed. `device-copy.test.ts`, `owner-mark.test.ts`, `library-statuses.test.ts` and `library-revisit.test.ts` now import the kept-state interface from `kept-state` instead of `state` and `library-statuses`; nothing else in them changed.

**Validation:** `vitest run tests/store` passed (218 tests); `tsc` (all three projects), ESLint, Prettier and knip passed. The full `pnpm check` ran once, on the branch's final HEAD after ticket 04 (see its closing comment).

**Not done:** the two-tab race ticket 02 recorded stays, since fixing it changes behaviour.
