# 04: The page starts its store through one module

Status: ready-for-agent
Blocked by: 03

Source: [the 2026-12-14 survey](../spec.md), deepening candidate 2 (Strong), which closes stability item S4.

**Problem:** an artifact page's inline script (`design-system/src/ArtifactLayout.astro:82-103`) decides how its store starts: the HTTP transport behind the device copy only when the build is the deployed one and the viewer isn't a visitor, throwaway state otherwise, and the device copy as its starting answers only in the first case. `LibraryLayout.astro:201-219` decides the Library's the same way. No test runs either script. Seam 3 assembles `startStore` itself (`tests/store/seeded-page.ts`, and `keptTransport` by hand in `device-copy.test.ts`), and `design-system/catalog/states.ts` assembles its own. A change that gives a visitor's page the HTTP transport, which would show visitors "Couldn't load your progress" since Access keeps `/api` closed, or starts it from the owner's device copy, passes every seam.

**What to build:** one module starts an artifact page's store from what the page knows: whether the build is the deployed one, the viewer, the artifact ID and content hash, and the page's questions. It takes the server's transport as an argument the layout leaves at the HTTP transport, so seam 3 starts pages through it with the in-memory transport as the server: two adapters at one seam. The Library's start moves the same way. The layouts' scripts shrink to one call each.

- [ ] Seam 3, through the new module: a visitor's page on the deployed build runs on throwaway state, so its answers never reach the server's transport, it never starts from or writes the device copy, and it never leaves the owner mark.
- [ ] Seam 3: the owner's page on the deployed build starts from the device copy and saves through the server's transport; a private artifact's page, which has no viewer, does the same.
- [ ] Seam 3: outside the deployed build, every page runs on throwaway state.
- [ ] `tests/store/seeded-page.ts` and the device-copy tests start pages through the new module wherever they assembled the start themselves.
- [ ] The catalog uses it where its seeded states fit; where they don't, it keeps `startStore`, and the closing comment says why.
- [ ] `pnpm check` passes.
