# 02: The device copy keeps an answer saved while a load was on its way

Status: resolved
Blocked by: None (can start immediately)

Source: [the 2026-12-14 survey](../spec.md), stability item S2.

**Problem:** `keptTransport` in `design-system/src/state.ts:118-141` writes the device copy from each response as it arrives. A load replaces the copy with the attempts it returns, and a save adds its answer to the copy. When a load sets out before a save and answers after it, the load's attempts (read before the save) overwrite the copy, and the saved answer is gone from it. The store's own state is unaffected (`refresh` re-adds confirmed answers), so the harm shows on the next page: it starts without that answer, and without its attempt if that was the attempt's first answer. Online, the check brings it back. Offline, the owner may answer again and see "Already answered on another device" for an answer this device gave.

A throwaway test reproduced it on 2026-12-14: `keptTransport` over a load held until after a save left the device copy at `[]`.

**What to build:** a load answered after a save it set out before keeps that save's answer in the device copy.

- [x] Seam 3, in `tests/store/device-copy.test.ts`: a load that sets out before a save and answers after it leaves the saved answer in the device copy, and the next page starts with it. Extend "the answers each load and save return are kept on the device…" if it reads naturally; otherwise a new test named after the behaviour.
- [x] A load with no save while it was on its way still replaces the copy, so a copy holding answers the server no longer returns follows the server.
- [ ] `pnpm check` passes.

Out of scope: two tabs racing on one device's copy. Record what you find about it in the closing comment, for ticket 03.

## Comments

### 2026-12-14: resolved

**Result:** `keptTransport` tracks each load while it's on its way, and every answer a save confirms (`saved` or `already answered`) for that artifact in the meantime goes back into the attempts the load keeps, as a save adds its answer (one answer per question per attempt, so an answer the load already had isn't doubled). The load's own outcome, which the store reads, is untouched: the copy is built from a clone. A load with no save on its way still replaces the copy.

**Commits:** `dafe1e2` (Keep an answer saved while a load was on its way in the device copy).

**Tests:** two new tests in `tests/store/device-copy.test.ts`, since the existing "the answers each load and save return…" saves only after its load has answered and wouldn't read naturally with a held load in it: "a load that set out before a save and answers after it keeps the saved answer on the device, and the next page starts with it" (failed before the fix: the copy was `[river]` only) and "a load with no save on its way replaces the copy, so answers the server no longer has leave it" (passes before and after; nothing covered the replacement before). Nothing changed or removed.

**Validation:** `vitest run tests/store` passed (218 tests); `tsc` (all three projects), ESLint and Prettier on the touched files passed. The full `pnpm check` runs on the final HEAD after ticket 04, and this ticket's last box is ticked then.

**Two tabs (out of scope, for ticket 03):** the fix knows only the saves made through the same `keptTransport`, so one page's own. Two tabs on one device share the copy, and the same race remains across them: tab A's load sets out, tab B saves (writing its answer into the copy), A's load answers and replaces the copy without B's answer. B's store still shows it, and the next page's check brings it back online, so the harm is the same as S2's and only offline. Saves don't lose each other across tabs: each reads, adds and writes the copy synchronously. A fix that would also cover tabs: snapshot the copy when a load sets out, and on its answer re-add every answer the copy gained since (any tab's save; another tab's load only adds answers the server has). That changes behaviour, so it isn't in ticket 03, which keeps behaviour as it is.
