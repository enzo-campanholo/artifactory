# 01: A save refused because the artifact changed says the artifact was updated

Status: resolved
Blocked by: None (can start immediately)

Source: [the 2026-12-14 survey](../spec.md), stability item S1.

**Problem:** the owner has an artifact open, an agent deploys a revision that removes or renames a question, and the owner answers that question. The Worker refuses the save with 409 `artifact changed` (`worker/index.ts:70-72`). `httpTransport().save` reads any 409 without a saved answer as `failed` (`design-system/src/http-transports.ts:38-43`), so the store marks the answer not saved (`state.ts:314-321`) and offers "Try saving again". Every retry, from the button, a focus or coming back online, fails the same way. No "This artifact was updated" notice appears while the tab stays visible: focus and online only retry (`state.ts:60-69`, `415-426`), and only a visibility change or a bfcache restore loads, which is what would notice the new content hash.

**What to build:** a save the server refuses because the artifact changed raises the artifact-updated notice at once, as a load with a new content hash does. The answer itself stays not saved. No visual change: the notice and the answer's status already exist.

- [x] The transport interface (`design-system/src/transport.ts`) gains a save outcome for "the artifact changed", and `httpTransport()` returns it for a 409 that carries no saved answer. A 409 with a saved answer is still `already answered`.
- [x] The store sets `notices.artifactUpdated` on that outcome and keeps the answer not saved.
- [x] The in-memory transport can force it, so seam 3 can test it.
- [x] Seam 2: `tests/worker/transports.test.ts`'s "a save to a question the artifact's question manifest doesn't have…" expects the new outcome (extend it; don't add a second test).
- [x] Seam 3: a store test named after the behaviour, such as "a save refused because the artifact changed says the artifact was updated".
- [x] `docs/agents/test-seams.md` › `tests/worker` names the new outcome in the transports' list.
- [ ] `pnpm check` passes.

Outside the design-system's visual work: no component, token or style changes, so no impeccable session is needed.

## Comments

### 2026-12-14: filed

A design question that doesn't block this ticket: whether such an answer should still offer "Try saving again", since a retry can't succeed until a reload. This ticket keeps the retry as it is; the notice's Reload is the way out.

### 2026-12-14: resolved

**Result:** a save the Worker refuses with 409 `artifact changed` now returns the new save outcome `artifact changed` from `httpTransport()` (a 409 with a saved answer is still `already answered`). The store raises `notices.artifactUpdated` on it and keeps the answer not saved, so it still offers "Try saving again", as the filing comment decided; after a sign-out it's lost, as a failed save is. The in-memory transport forces it with the forced outcome `question removed`. The device copy and the owner mark treat it as they treated `failed`: nothing kept, no mark. No component, token or style changed.

**Commits:** `f61daef` (Say the artifact was updated when a save is refused because it changed).

**Tests:** seam 2's "a save to a question the artifact's question manifest doesn't have…" now expects `artifact changed` (renamed "…is refused because the artifact changed"); seam 3 gains "a save refused because the artifact changed says the artifact was updated, and the answer stays not saved" in `tests/store/store.test.ts`. Both failed before the fix. `docs/agents/test-seams.md` › `tests/worker` and `CODING_STANDARDS.md` › seam 2's outcome list name the new outcome. Nothing removed.

**Validation:** `vitest run tests/store tests/worker` passed (252 tests); `tsc` on the platform, Worker and Worker-test projects, ESLint and Prettier on the touched files passed. The full `pnpm check` runs once on the final HEAD after ticket 04; that ticket's closing comment records it, and this box is ticked then.
