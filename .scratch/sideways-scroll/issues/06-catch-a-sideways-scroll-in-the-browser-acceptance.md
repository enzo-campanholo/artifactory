# 06: Catch a sideways scroll in the browser acceptance

Status: resolved
Blocked by: None (can start immediately)

**Problem:** tickets 01 to 05 fixed sideways scroll and content cut off past the screen's edge at 320 px and 200% text, with no regression test ([01's closing comment](01-keep-the-eye-catalog-page-inside-320-px.md) gives the reason). Seams 1 to 5 run under happy-dom or against the build's output, and neither lays a page out. The one seam with a real browser is `scripts/verify-browser.ts`'s opt-in acceptance (`ARTIFACTORY_BROWSER_ACCEPTANCE=1`, [test-seams.md](../../../docs/agents/test-seams.md) › `tests/check`). So only a manual sweep would catch any of these coming back.

**What to build:** a reflow case in that acceptance. It lays out the built fixture pages at 320 px with the browser's text at 200% (a 32 px default font), and fails naming the page and the element when anything reaches past the screen's edge.

- [x] `verify-browser.ts`'s acceptance gains a reflow case: a 320 px viewport with a 32 px default font, on the artifact it already checks and on the built pages tickets 01 to 05 fixed that the public build has (the eye's catalog page, the sample's Stage, the end of the page, the signed-out notice, and the phone bar slid in).
- [x] The case fails when the page scrolls sideways (`scrollWidth > clientWidth`). It also fails when a fixed element, such as the phone bar's button, reaches past the viewport, since a fixed element doesn't make the page scroll. The failure names the page and the element.
- [x] A broken fixture shows that each failure mode fails, as the acceptance's other cases do.
- [x] Each of tickets 01 to 05, reverted on a scratch branch, makes the case fail, or this ticket records why a revert doesn't.
- [x] It runs only with `ARTIFACTORY_BROWSER_ACCEPTANCE=1`: `pnpm check` takes no longer and touches nothing new.
- [x] `docs/agents/test-seams.md` and `docs/agents/browser-verification.md` describe the new case.

## Comments

### 2026-12-16: approved

**Approved:** the owner agreed, in the orchestrator thread (`11d25e9d-4a87-4999-ba7d-33fecc521dca`) on 2026-12-16, to the follow-up that [01's closing comment](01-keep-the-eye-catalog-page-inside-320-px.md) left for them: extend `verify-browser.ts`'s opt-in acceptance contract with a reflow case. The owner confirmed that this work may change files outside `artifacts/`. Scope: `scripts/verify-browser.ts`, its acceptance test and fixtures under `tests/check/`, and the two docs named above. No new seam.

### 2026-12-16: claimed

Claimed by the implementation agent the orchestrator thread (`11d25e9d-4a87-4999-ba7d-33fecc521dca`) delegated it to, in a fresh worktree on branch `t3/reflow-acceptance-case` from `main` at `3ad48c3`. An earlier claim ended at a quota before any work, and its branch was deleted.

### 2026-12-16: resolved

**Result:** `scripts/verify-browser.ts` ends with six reflow cases: `reflow-artifact` (the artifact it's given) and `reflow-catalog-eye`, `-stage`, `-saved-wrong`, `-public-signed-out` and `-saved-right`. Each case lays its page out at a 320 px viewport with Chrome's default font at 32 px (`Page.setFontSizes`, as the browser's text size at 200% sets it; the case first asserts that a `medium` font computes to 32 px). Where the page has a phone bar, the case slides it in by focusing the bar's first button and asserts it's on screen. It then fails with one assertion naming the page (`/catalog/eye/ at 320 px with 32 px text: nothing past the screen's edge`). The expected value is `{ scrollWidth: <clientWidth>, pastTheEdge: [] }`, and the actual names each outermost element whose box reaches past either edge (parent and element, its text, its left and right edges), skipping elements clipped by an ancestor that doesn't overflow visibly. So a page that scrolls fails, and so does a fixed element past the edge, whose scroll width stays 320. The acceptance's positive test expects all six to pass on its fixture build, with the fixture artifact's bar slid in. Two broken fixtures fail only their own case, by page and element: the eye's "Alive" row given back its `minmax(19rem, 1fr)` (scrolls, `figure.eye-pose`), and the phone bar kept on one line with Next question unshrinking on `/catalog/saved-right/` (no scroll, `artifact-attempt.artifact-bar > button.control-button`). `test-seams.md` and `browser-verification.md` describe the case. Nothing outside the approved scope changed.

**The sample's Stage:** fixture repos leave `artifacts/` out (`pathsUnreadByTests`, `scripts/check/seams.ts`), so the acceptance can't build the sample without making a test read `artifacts/`. In the acceptance, `/catalog/stage/` stands in for it, and fails with 02 reverted, as the sample does. The sample itself is checked by running the CLI on the repo's own build (`verify-browser.ts rsa-from-scratch`), which is how the reverts below were run. On that build the sample's `native-table-scroll` case fails, as it does on `main`, because the sample has no table that overflows at 393 px, which `browser-verification.md` asks of the artifact. That's no regression.

**Commits:** `a683179` (the case and its tests), `0622007` (docs), and this comment.

**Reverts:** each scratch branch (local only, kept) reverses one ticket's fix on `0622007` with `git show <fix> -- <files> | git apply -R`. Its build was then checked with `scripts/heavy node scripts/verify-browser.ts rsa-from-scratch`. Each fails only the pages its ticket fixed:

| Ticket | Reverted | Scratch commit | Reflow cases failing (scroll width; element past the edge) |
| --- | --- | --- | --- |
| 01 | `3d65281`'s `eye.astro` | `4b4c2b8` | `catalog-eye` (648; `div.eye-poses-row.eye-poses-row-alive > figure.eye-pose`, 40–648) |
| 02 | `2f604f6`'s and `3d65281`'s `page.css` | `1cde0c6` | `artifact`, the sample (381; `div.stage-controls > form.stage-input` and `> div.step-controls`, 40–381), `catalog-stage` (409; `div.stage-controls > fieldset.stage-choice`, 40–356) |
| 03 | `3565b00`'s `page.css` | `d268d9e` | `catalog-saved-wrong` (419; `section.page-close > artifact-attempt.artifact-close-attempt` and `> artifact-attempts-panel.attempts-panel`, 40–419) |
| 04 | `3565b00`'s `state-notices.css`, `StateNotices.astro` | `2dfe879` | `catalog-public-signed-out` (334; `p.state-notice > span.state-notice-joined`, 32–334) |
| 05 | `3565b00`'s `ArtifactFrame.astro` | `6b56960` | `artifact`, `catalog-saved-wrong`, `catalog-public-signed-out`, `catalog-saved-right` (320, no scroll; `artifact-attempt.artifact-bar > button.control-button`, 72–356, 72–332, 72–418, 72–418) |

With all five reverted (`0ff241e`), the acceptance's positive test fails. All six reflow cases fail on the fixture build, the fixture artifact's included: its Next question spans 40–324 px. On the pre-fix build the first sweep left (`/tmp/ss/dist-before`), all six fail with the numbers tickets 01 to 05 recorded. The evidence is local and untracked, in `/tmp/sideways06/reverts/`.

**Validation:**

- On `main`'s build (`3ad48c3`) the six reflow cases pass, with nothing past the edge on any page.
- `scripts/heavy env ARTIFACTORY_BROWSER_ACCEPTANCE=1 pnpm exec vitest run tests/check/browser-verification.test.ts -t "production browser evidence"` on `a683179`: 10 passed (the positive test, the seven existing broken fixtures and the two new ones), in 214 s.
- Without the flag the new tests sit inside the existing `describe.skipIf`, so `pnpm check` runs nothing new. The full acceptance with the flag and `scripts/heavy pnpm check` run on the commit that carries this comment.

**Left:** none of the checked pages has a sideways scroll on `main`, so nothing new to report to the owner. The case checks one width and one text size on six pages, not the full 320–1920 px sweep that tickets 01 to 05 ran by hand.

### 2026-12-16: verified

An independent verifier (Claude Code Opus 5.5) reviewed `main..6bec1e0`. Verdict: merge after fixes.

- **Confirmed:** 34 of 34 acceptance cases passed. Its own reverts of 01, 03, 04 and 05, made on fresh branches, failed exactly the cases the table above gives. The phone bar is slid in when measured. Each broken fixture fails only its own case, and `pnpm check` runs nothing new.
- **Fixed, medium:** the case skipped any element with an ancestor whose `overflow-x` wasn't `visible`. But no ancestor clips a fixed element, and only a positioned ancestor clips an absolute one. So `.artifact{overflow-x:clip}`, the usual quick fix for a sideways scroll, hid the phone bar's button past the edge, and the case passed. On `/catalog/eye/` with `overflow-x:hidden`, the failure named no element. The check now follows only the containing-block chain. A third broken fixture, `phone-bar-button-past-a-clipping-frame`, holds it.
- **Fixed, low:** `browser-verification.md` and `test-seams.md` now say the case reports elements "outside a box that scrolls or clips it", which is what the code does. Every element it skips on the base build is a table, code, an equation, a figure's Stage or visually hidden text.

The orchestrator applied both fixes after rebasing onto `main` (`d5437a8`). The verifier's report and probes are outside the repo.
