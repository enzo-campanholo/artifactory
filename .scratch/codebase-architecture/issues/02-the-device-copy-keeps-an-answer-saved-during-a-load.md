# 02: The device copy keeps an answer saved while a load was on its way

Status: ready-for-agent
Blocked by: None (can start immediately)

Source: [the 2026-12-14 survey](../spec.md), stability item S2.

**Problem:** `keptTransport` in `design-system/src/state.ts:118-141` writes the device copy from each response as it arrives. A load replaces the copy with the attempts it returns, and a save adds its answer to the copy. When a load sets out before a save and answers after it, the load's attempts (read before the save) overwrite the copy, and the saved answer is gone from it. The store's own state is unaffected (`refresh` re-adds confirmed answers), so the harm shows on the next page: it starts without that answer, and without its attempt if that was the attempt's first answer. Online, the check brings it back. Offline, the owner may answer again and see "Already answered on another device" for an answer this device gave.

A throwaway test reproduced it on 2026-12-14: `keptTransport` over a load held until after a save left the device copy at `[]`.

**What to build:** a load answered after a save it set out before keeps that save's answer in the device copy.

- [ ] Seam 3, in `tests/store/device-copy.test.ts`: a load that sets out before a save and answers after it leaves the saved answer in the device copy, and the next page starts with it. Extend "the answers each load and save return are kept on the device…" if it reads naturally; otherwise a new test named after the behaviour.
- [ ] A load with no save while it was on its way still replaces the copy, so a copy holding answers the server no longer returns follows the server.
- [ ] `pnpm check` passes.

Out of scope: two tabs racing on one device's copy. Record what you find about it in the closing comment, for ticket 03.
