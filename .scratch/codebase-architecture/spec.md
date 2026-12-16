# Codebase architecture and stability survey

Status: resolved

Source: the architecture and stability survey of 2026-12-14, made with the `improve-codebase-architecture` skill (steps 1 and 2 only) at `acea020`. The survey's HTML report was written outside the repo; this spec carries everything the tickets need.

## Scope

The survey looked first where the history and the owner's goal point: the state store, the device copy, the Worker, the page's wiring of the store, and the build-time passes that read rendered HTML. The 2026-11-10 review's settled outcomes are not re-suggested: the Library row statuses' two copies held to one literal by seam 3, `pnpm look` and the catalog reading the Stage's host, and the HTTP transports tested against the Worker at seam 2.

The check machinery (`scripts/check/**`, `scripts/heavy*`, `vitest.config.ts`, the test suites' structure) is being rewritten for speed in parallel. Findings there are recorded, and their tickets are blocked on that work rather than proposing edits that would collide with it.

## Deepening candidates, ranked

1. **One module for the device copy** (Strong, local-substitutable). What this device keeps, when it's written, what signing out forgets and what leaves the owner mark are spread over `state.ts` (`keptKey`, `keeping`, `forgetKeptState`, `keptAttempts`, `keptTransport`), `library-statuses.ts` (`keptSummariesKey`, `keptLibraryTransport`), `owner-mark.ts`, `ThemeHead.astro` and the two inline paint scripts. The device copy is a transport decorator that writes whatever response arrives last, which is how stability item S2 happens. Deepen: one module owns every key and rule, and orders a load against the saves made while it was on its way. Ticket 03.
2. **The page starts its store through one module** (Strong, ports & adapters). Which transport an artifact page uses, and whether it starts from the device copy, is decided by the viewer and the build in an inline script in `ArtifactLayout.astro` (and the Library's in `LibraryLayout.astro`) that no test runs. `tests/store/seeded-page.ts`, the device-copy tests and `design-system/catalog/states.ts` each assemble `startStore` by hand. Deepen: one module decides the start; the layouts, the tests and, where it fits, the catalog call it, with the HTTP and in-memory transports as the seam's two adapters. Ticket 04.
3. **One loading lifecycle for the store and the Library statuses** (Worth exploring, in-process). `createStore` and `startLibraryStatuses` each carry the in-flight guard, the "failed only before the first load" rule, signing out stopping every load, `keepFresh`, listeners and a start queue (`whenStoreStarts`, `whenLibraryStatusesStart`), and `state-notices.ts` defines its own `NoticeSource` shape over both. Neither can stop listening (S6). Ticket 09 holds the design conversation, now that ticket 07 is resolved.
4. **One reader of rendered HTML for build-time passes** (Worth exploring, in-process). Seven hand-written regex readers each restate Astro's quoting rule: `html-tags.ts`, `question-markers.ts` (`questionStartTags`, which needs `questionAttributes()` spread first on the tag), `artifact-outline.ts`, `statements.ts`, `src/built-output.ts`, `src/first-paint.ts`, and the `lang` regex in `scripts/look.ts` and `scripts/verify-browser.ts` — plus `src/math-font.ts`, which landed after the survey. The questions block, which the page's store and the question manifest both read, rests on that attribute order. Ticket 10 holds the design conversation.
5. **The Worker's request handling owns its failures** (Speculative). Thrown errors escape `worker/index.ts`, and one status (409) carries both "already answered" and "artifact changed". The two concrete problems are tickets 01 and 05; a wider routing module isn't needed for them.

## Stability findings, ranked by severity

| #   | Severity    | Where | Failure scenario | Verified | Ticket |
| --- | ----------- | ----- | ---------------- | -------- | ------ |
| S1  | Medium      | `design-system/src/http-transports.ts:38-43`, `state.ts:314-321, 415-426, 60-69`, `worker/index.ts:70-72` | A save refused because the artifact changed reads as failed: the answer shows "Not saved", every retry fails the same way, and no "This artifact was updated" notice appears while the tab stays visible. | Read | 01 |
| S2  | Medium–low  | `design-system/src/state.ts:118-141` | A load that set out before a save and answers after it overwrites the device copy without the saved answer. | Throwaway test | 02 |
| S3  | Medium–low  | `src/built-output.ts:50-53`, `src/build-failures.ts:48-50` | Any Astro command starting in the checkout (`pnpm dev` isn't queued) deletes a running build's failure record, so a broken build can stamp its build ID and pass the check. | Read, not reproduced | 06 |
| S4  | Low         | `design-system/src/ArtifactLayout.astro:87-101`, `LibraryLayout.astro:210-218` | No test runs the page's own start: a visitor's page given the HTTP transport, or started from the device copy, passes every seam. | Read and grep | 04 |
| S5  | Low         | `worker/index.ts:17-41`, `worker/access.ts:76-93` | A failed Access certs fetch or a D1 error escapes the fetch handler; the runtime answers its own 500 page. The page reads it as failed. | Read | 05 |
| S6  | Low         | `design-system/src/state.ts:60-69`, `library-statuses.ts:106` | `keepFresh` listeners are never removed: in a test file, every earlier store keeps loading, and writing the device copy, on later focus, online, visibility and bfcache events. | Throwaway test | 07 |
| S7  | Low         | `tests/check/valid-artifacts.test.ts:1864, 2748-2755` | `today` is read before `pnpm new` stamps its date; a run across São Paulo midnight fails. | Read | 08 |
| S8  | Low         | `tests/stepping/stage.test.ts:96, 252, 351` | A fixed 100 ms `settled()` before a negative assertion passes vacuously when a build's import is slower; tests in a `describe` share one Stage from `beforeAll`. | Unverified | none |
| S9  | Low, latent | `design-system/src/stage-element.ts:184-203`, `stepper-element.ts:24-29` | `connectedCallback` isn't idempotent: a Stage or Stepper moved in the DOM gets a second `StepRow` (one press, two steps) and second hit areas. Nothing moves them today. | Read | none |

S8 and S9 aren't tickets: S8 is unverified and sits in the test suites being restructured, and S9 has no trigger today.

## For the performance pass

- `store.answers.questions` deep-clones every question on each read, and `QuestionAnswer` reads it two or three times per question per store change (`state.ts:447-449`, `question-answer.ts:357-364`).
- `blocking="render"` holds an artifact page's first paint until its whole module graph loads (`src/first-paint.ts`).
- The build reads and parses every built page twice (`src/built-output.ts:63, 76`).

## Implementation order

01, 02, 03, 04, 05; then candidate 3 once ticket 07 is triaged; after the faster-checks work lands, 06 and 08. Candidate 4 when the build-time passes next change.

## Tickets

- [01: A save refused because the artifact changed says the artifact was updated](issues/01-a-save-refused-because-the-artifact-changed-says-so.md)
- [02: The device copy keeps an answer saved while a load was on its way](issues/02-the-device-copy-keeps-an-answer-saved-during-a-load.md)
- [03: One module for the device copy](issues/03-one-module-for-the-device-copy.md)
- [04: The page starts its store through one module](issues/04-the-page-starts-its-store-through-one-module.md)
- [05: The Worker answers its own errors](issues/05-the-worker-answers-its-own-errors.md)
- [06: A build's failures survive another Astro command in the checkout](issues/06-a-build-s-failures-survive-another-astro-command.md)
- [07: A test's stores stop listening when it ends](issues/07-a-test-s-stores-stop-listening-when-it-ends.md)
- [08: The new-artifact date test holds across midnight](issues/08-the-new-artifact-date-test-holds-across-midnight.md)
- [09: One loading lifecycle for the store and the Library statuses](issues/09-one-loading-lifecycle-for-the-store-and-the-library-statuses.md)
- [10: One reader of rendered HTML for build-time passes](issues/10-one-reader-of-rendered-html-for-build-time-passes.md)

## Comments

### 2026-12-14: approved

**Approved:** the owner asked for this survey in the orchestrator thread on 2026-12-14. Implementation of each ticket is approved for the orchestrator to schedule unless the ticket says it needs an owner decision.

**Unresolved:** tickets 05 and 07 each need an owner decision, named in the ticket's own comment. Neither blocks the other tickets.

### 2026-12-16: closed

Every ticket is settled: 01–04 and 06–11 resolved, 05 wontfix. The decisions 05 and 07 needed were left by the owner to the orchestrator and are recorded in their own comments, and the owner confirmed ticket 11's test on 2026-12-16. Nothing in the survey is left open.
