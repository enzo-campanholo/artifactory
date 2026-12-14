# 04: The page starts its store through one module

Status: resolved
Blocked by: 03

Source: [the 2026-12-14 survey](../spec.md), deepening candidate 2 (Strong), which closes stability item S4.

**Problem:** an artifact page's inline script (`design-system/src/ArtifactLayout.astro:82-103`) decides how its store starts: the HTTP transport behind the device copy only when the build is the deployed one and the viewer isn't a visitor, throwaway state otherwise, and the device copy as its starting answers only in the first case. `LibraryLayout.astro:201-219` decides the Library's the same way. No test runs either script. Seam 3 assembles `startStore` itself (`tests/store/seeded-page.ts`, and `keptTransport` by hand in `device-copy.test.ts`), and `design-system/catalog/states.ts` assembles its own. A change that gives a visitor's page the HTTP transport, which would show visitors "Couldn't load your progress" since Access keeps `/api` closed, or starts it from the owner's device copy, passes every seam.

**What to build:** one module starts an artifact page's store from what the page knows: whether the build is the deployed one, the viewer, the artifact ID and content hash, and the page's questions. It takes the server's transport as an argument the layout leaves at the HTTP transport, so seam 3 starts pages through it with the in-memory transport as the server: two adapters at one seam. The Library's start moves the same way. The layouts' scripts shrink to one call each.

- [x] Seam 3, through the new module: a visitor's page on the deployed build runs on throwaway state, so its answers never reach the server's transport, it never starts from or writes the device copy, and it never leaves the owner mark.
- [x] Seam 3: the owner's page on the deployed build starts from the device copy and saves through the server's transport; a private artifact's page, which has no viewer, does the same.
- [x] Seam 3: outside the deployed build, every page runs on throwaway state.
- [x] `tests/store/seeded-page.ts` and the device-copy tests start pages through the new module wherever they assembled the start themselves.
- [x] The catalog uses it where its seeded states fit; where they don't, it keeps `startStore`, and the closing comment says why.
- [x] `pnpm check` passes.

## Comments

### 2026-12-14: resolved

**Result:** `design-system/src/page-start.ts` (exported as `@artifactory/design-system/page-start`) starts a page's store. `startArtifactPage({ deployed, viewer, artifactId, contentHash, questions }, server)` runs the owner's page and a private artifact's page (no viewer) on the deployed build on `server` behind the device copy, starting from the device copy; a visitor's page there, and every page outside the deployed build, on empty throwaway state. `startLibraryPage({ deployed, buildId }, server)` does the same for the Library's statuses. `server` defaults to the HTTP transport, which the layouts leave it at; seam 3 passes the in-memory transport, so the HTTP and in-memory transports are the seam's two adapters. `ArtifactLayout`'s script now reads the page's dataset and makes one call (the viewer narrowed to `owner`, `visitor` or none, with any other value treated as none, as `!== "visitor"` treated it before), and `LibraryLayout`'s makes one call. Both layouts still set `data-store-started` themselves: `scripts/verify-browser.ts` finds the page's module by that text in its source, and `StartFailed` reads it. A build of the sample showed no new module request: artifact pages already loaded the Library statuses' chunk through `StateNotices`.

**Commits:** `a3a983d` (Start a page's store through one module), `1ee48a3` (Say why the catalog's seeded states start the store themselves).

**Tests:**

- Added `tests/store/page-start.test.ts`, through the new module: a visitor's page on the deployed build (no answer reaches the server, the device copy is neither read nor written, no owner mark); the owner's page and a private artifact's page on the deployed build (start from the device copy, save through the server); outside the deployed build, the owner's, a visitor's and a private artifact's page on throwaway state; and outside the deployed build the Library on throwaway state. Each start rule was checked by breaking it: giving every non-visitor page the server fails the two "outside the deployed build" cases, and giving visitors the server fails the visitor's case.
- `tests/store/seeded-page.ts` gains `openArtifactPage`, `openOwnersPage` (both through `startArtifactPage`) and `keptFromAnEarlierLoad` (a device that loaded the artifact before). `openPage` still calls `startStore`: it is the store over a seeded, forceable in-memory server with any starting answers, for the store, question and notice tests, and no page's start gives that, for the same reason the catalog's seeded states keep `startStore`.
- Every page in `device-copy.test.ts` now starts through the module as the owner's page on the deployed build, its device copy put there by an earlier load instead of passed as `startFrom`. "a device with no copy of an artifact starts it from no answers" opens such a page and checks it shows no attempts, which is stronger than its old check of the copy alone. The two pages in `owner-mark.test.ts` that assembled a start and the two Library starts in `library-statuses.test.ts` that wrapped the kept transport by hand also go through the module. No test removed; every assertion kept.
- `docs/agents/test-seams.md` › `tests/store` names the page's start, and ticket 02's case under the device copy.

**Catalog:** its "Unanswered" and "Model answer shown" states start through `startArtifactPage` as a local build would. Every other state keeps `startStore`, as its comment says: it seeds attempts, forces an outcome or starts from answers, and a page's own start gives a local build only empty throwaway state.

**Validation:** `vitest run tests/store` passed (225 tests); `tsc` (all three projects), ESLint, Prettier and knip passed on the touched files; `pnpm build` passed. The full `pnpm check` ran on the branch's final HEAD, the commit that closes this ticket, with a clean tree; a result written here would change that HEAD, so it is in the implementation report, and `scripts/heavy --status --json` in the worktree shows it.

**Review:** a self-review of tickets 01 to 04's diff against `CODING_STANDARDS.md` and the tickets. The `code-review` skill's review, which runs in sub-agents, wasn't run: this implementation run was told to start none. It is left for the orchestrator.
