# 03: One module for the device copy

Status: ready-for-agent
Blocked by: 02

Source: [the 2026-12-14 survey](../spec.md), deepening candidate 1 (Strong).

**Problem:** the device copy's rules live in seven places. `design-system/src/state.ts` holds `keptKey`, `keeping`, `forgetKeptState`, `keptAttempts` and `keptTransport`; `library-statuses.ts` holds `keptSummariesKey` and `keptLibraryTransport`; `owner-mark.ts` leaves the owner mark; `ThemeHead.astro` reads it; and `library-row-statuses-paint.js` and `library-revisit-paint.js` read the Library's statuses from it. What is kept, the reserved `artifactory:` prefix that signing out clears, the owner mark's place outside that prefix, and the order of writes (ticket 02) are each known in more than one module.

**What to build:** one module owns the device copy and the owner mark: every storage key, what each load and save writes, what signing out forgets, and the order ticket 02 fixed. The store and the Library statuses use its interface instead of the decorators and key helpers they import today. The inline paint scripts stay inline classic scripts and keep getting their key from the layout. The code keeps calling it kept state (`kept…`), as `GLOSSARY.md` › Device copy says.

- [ ] No behaviour changes: every test in `tests/store` passes, rewritten only where it imported an export that became internal.
- [ ] The tests of the device copy and the owner mark (`device-copy.test.ts`, `owner-mark.test.ts`, and the device-copy cases in `library-statuses.test.ts`) cross the new module's interface, as callers do.
- [ ] Exports that only the module itself uses are gone, and knip passes.
- [ ] `pnpm check` passes.

Seam 3 owns the device copy and the owner mark; no new seam. Read ticket 02's closing comment for anything it found about two tabs.
