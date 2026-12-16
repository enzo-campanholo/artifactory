# 06: Catch a sideways scroll in the browser acceptance

Status: claimed
Blocked by: None (can start immediately)

**Problem:** tickets 01 to 05 fixed sideways scroll and content cut off past the screen's edge at 320 px and 200% text, with no regression test ([01's closing comment](01-keep-the-eye-catalog-page-inside-320-px.md) gives the reason). Seams 1 to 5 run under happy-dom or against the build's output, and neither lays a page out. The one seam with a real browser is `scripts/verify-browser.ts`'s opt-in acceptance (`ARTIFACTORY_BROWSER_ACCEPTANCE=1`, [test-seams.md](../../../docs/agents/test-seams.md) › `tests/check`). So only a manual sweep would catch any of these coming back.

**What to build:** a reflow case in that acceptance. It lays out the built fixture pages at 320 px with the browser's text at 200% (a 32 px default font), and fails naming the page and the element when anything reaches past the screen's edge.

- [ ] `verify-browser.ts`'s acceptance gains a reflow case: a 320 px viewport with a 32 px default font, on the artifact it already checks and on the built pages tickets 01 to 05 fixed that the public build has (the eye's catalog page, the sample's Stage, the end of the page, the signed-out notice, and the phone bar slid in).
- [ ] The case fails when the page scrolls sideways (`scrollWidth > clientWidth`). It also fails when a fixed element, such as the phone bar's button, reaches past the viewport, since a fixed element doesn't make the page scroll. The failure names the page and the element.
- [ ] A broken fixture shows that each failure mode fails, as the acceptance's other cases do.
- [ ] Each of tickets 01 to 05, reverted on a scratch branch, makes the case fail, or this ticket records why a revert doesn't.
- [ ] It runs only with `ARTIFACTORY_BROWSER_ACCEPTANCE=1`: `pnpm check` takes no longer and touches nothing new.
- [ ] `docs/agents/test-seams.md` and `docs/agents/browser-verification.md` describe the new case.

## Comments

### 2026-12-16: approved

**Approved:** the owner agreed, in the orchestrator thread (`11d25e9d-4a87-4999-ba7d-33fecc521dca`) on 2026-12-16, to the follow-up that [01's closing comment](01-keep-the-eye-catalog-page-inside-320-px.md) left for them: extend `verify-browser.ts`'s opt-in acceptance contract with a reflow case. The owner confirmed that this work may change files outside `artifacts/`. Scope: `scripts/verify-browser.ts`, its acceptance test and fixtures under `tests/check/`, and the two docs named above. No new seam.

### 2026-12-16: claimed

Claimed by the implementation agent the orchestrator thread (`11d25e9d-4a87-4999-ba7d-33fecc521dca`) delegated it to, in a fresh worktree on branch `t3/reflow-acceptance-case` from `main` at `3ad48c3`. An earlier claim ended at a quota before any work, and its branch was deleted.
