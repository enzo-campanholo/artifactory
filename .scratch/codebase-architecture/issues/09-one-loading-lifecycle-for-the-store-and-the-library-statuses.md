# 09: One loading lifecycle for the store and the Library statuses

Status: resolved
Blocked by: None (ticket 07 is resolved)

Source: [the 2026-12-14 survey](../spec.md), deepening candidate 3 (Worth exploring), and stability item S6 through [ticket 07](07-a-test-s-stores-stop-listening-when-it-ends.md). This ticket is the design conversation the spec asked for. The owner picks an option below. Once they have, this ticket gets its checklist and goes to `ready-for-agent`.

## What's duplicated today

Read at `78ef611`. The spec's wording is older than `d4dcd2e` ("decouple Library from artifact store"). That commit already moved `keepFresh` into `keep-fresh.ts`, and moved the notice band's start queue and `NoticeSource` into `notice-source.ts`, so that the Library and Drafts pages no longer bundle `state.ts` and artifact pages no longer bundle `library-statuses.ts`. Every option below must keep that split. What's left:

| Rule | The store (`design-system/src/state.ts`) | The Library statuses (`design-system/src/library-statuses.ts`) | Seam-3 test for the store | Seam-3 test for the statuses |
| --- | --- | --- | --- | --- |
| In-flight guard: a load asked for while one is on its way is dropped, not queued | `215`, `374-377` | `100`, `106-109` | `store.test.ts:308` | **none** |
| A failed load shows its notice only before the first load succeeds | `386-388` (`!checked`) | `117-119` (`!loaded`) | `store.test.ts:456` | `library-statuses.test.ts:225`, `:405` |
| Signing out stops every load and clears the load-failed notice | `262-268`, `374`, `389-391`; a save's sign-out too, `293-295` | `106`, `120-123` | `store.test.ts:218`, `:243`; `state-notices.test.ts:109` | `library-statuses.test.ts:106`, `:122` |
| Retry reloads only after a failed load | `396-398` | `128-130` | `store.test.ts:198`; `state-notices.test.ts:63`, `:83` | `library-statuses.test.ts:87`, `:169` |
| `keepFresh` wiring (focus and online retry, returning to the tab and bfcache reload) | `408`, `411` (shared `keep-fresh.ts:1-10`) | `132-133` | `store.test.ts:153`, `:198`, `:256` | `library-statuses.test.ts:87`, `:200` |
| Listeners told after every load, failed loads included | `231-235`, `393`, `505-508` | `103`, `125`, `146-149` | `store.test.ts:456` (`nextChange` on a failed refresh) | `library-statuses.test.ts:225`, `:405` |
| Start queue: the page's one value, and consumers waiting for it | `513-539` (`whenStoreStarts`) | `89-90`, `151-160` (`whenLibraryStatusesStart`) | `question-before-store.test.ts:5` | none (tests start before they mount) |
| Notice band's start queue | `notice-source.ts:32-43` (`publishNoticeSource` from `state.ts:531` and `library-statuses.ts:152`) | same | none | none |

The duplicated lifecycle is about 15 lines in each file, plus three copies of an 8-line start queue. Each page bundles only one lifecycle copy, so merging the copies saves no bytes on any page.

`NoticeSource` (`notice-source.ts:22-30`) is not a third copy of the lifecycle. It is the one interface `StateNotices` (`state-notices.ts:51-64`) depends on, and it's typed structurally so that the notice band imports neither the store nor the statuses. That's what d4dcd2e's split needs. Every option keeps it.

### Where the two copies already behave differently

Each difference is deliberate, and each one is what a merge could break:

1. **A first load that agrees tells no one.** When the store's first load agrees with the device copy, it sets `checked` and returns before `changed()` (`state.ts:362-371`, `380-383`), so listeners aren't told and `version` doesn't move. The statuses tell their listeners after every load (`library-statuses.ts:125`). The painted rows and the revisit section survive the extra call only because they compare markup before writing (`library-revisit.ts`, `library-row-statuses.ts`).
2. **The store's Retry does more.** Retry returns early when signed out (`state.ts:397`). It then re-sends every unsaved answer (`399-406`), and focus and online reach that through `keepFresh`. The statuses' retry only reloads, and leaves the sign-out check to `load()`'s guard.
3. **A sign-out loses answers.** The store's `signOut()` also marks every unsaved answer lost (`state.ts:266-267`), and a save can sign out as well as a load (`293-295`). The statuses can only sign out on a load. Forgetting the device copy isn't in either one: the kept transports do it (`kept-state.ts`, `kept-library.ts`).
4. **Listeners also invalidate caches.** The store's `changed()` bumps `version`, which invalidates `attempts` and `shownAttempt` (`state.ts:232-235`, `421-457`). The statuses have no cache.
5. **The two loads take different arguments and arrive differently.** The store loads by `artifactId` and branches on the device copy, refreshes and attempt switches (`receive`, `refresh`). The statuses replace their summaries and compare build IDs.
6. **One rule is tested for one copy only.** No seam-3 test covers the statuses' in-flight guard. A merge that broke it for the Library would pass every test.

### Stopping listening (S6, ticket 07)

Ticket 07 closed S6 on the tests' side, with no production change. Each test runs on a happy-dom page of its own, closed when it ends (`tests/store/page-per-test.ts`). Its triage rejected a `stop()` with no production caller, and that still holds: no page ever stops its store.

One thing the fresh page doesn't reset: the start queues keep their value in module state (`state.ts:513`, `library-statuses.ts:89`, `notice-source.ts:32`), and module state outlives a test's page. So when an element connects in a later test before that test starts its store, it joins an earlier test's store. No test does that today. Every test starts its store or statuses before mounting. The one test that mounts first, `question-before-store.test.ts`, is alone in its file. That's a convention nothing enforces (see question 3).

## Options

### Option 1: keep both copies, and test the one rule only the store has tested

- **Interface:** unchanged.
- **What moves:** nothing. Add one seam-3 test to `library-statuses.test.ts`: "returning to the Library while the statuses are loading asks the transport for them once". It mirrors `store.test.ts:308`: a transport that counts its loads, two `visibilitychange` events and a persisted `pageshow` while a load is held, then expect 2 loads. Break the guard to watch it fail.
- **Callers after:** unchanged.
- **Stopping listening:** unchanged, through `page-per-test.ts`.
- **Tests:** after this, each rule in the table has a test for both copies (the start queues aside). Those tests are what holds the copies to the same behaviour, the way seam 3 already holds the Library row statuses' two copies to one literal.
- **Size:** about 25 lines of test, and no product code.
- **Cost on the client:** none.
- **Regression risk:** none. The copies can still drift, but only through a change that a seam-3 test then catches.

### Option 2: option 1, plus one start queue for the three

- **Interface:** one helper in place of three hand-written queues:

  ```ts
  // design-system/src/page-start-queue.ts
  export function pageStartQueue<Value>(): {
    start(value: Value): void; // the page's value from now on; waiting consumers connect, in order
    whenStarted(connect: (value: Value) => void): void; // now if started, else on the next start
  };
  ```

- **What moves:** `state.ts:513-514,530,532,536-539` becomes `const storeStart = pageStartQueue<Store>()`, with `whenStoreStarts = storeStart.whenStarted`. `library-statuses.ts:89-90,151,153,157-160` goes the same way, and so does `notice-source.ts:32-43`. The exported names `whenStoreStarts`, `whenLibraryStatusesStart`, `publishNoticeSource` and `whenNoticeSourceStarts` stay, so no consumer changes.
- **Callers after:** `question-element.ts:130`, `attempts-panel.ts:30`, `artifact-attempt.ts:72`, `library-revisit.ts:75` and `state-notices.ts:52` stay as they are.
- **Stopping listening:** as option 1. The queue would also be the one place to key the page's value to its `document`, if the owner wants the start queues reset per test (question 3).
- **Tests:** option 1's test, plus `question-before-store.test.ts` covering the queue through the store. No test reaches the helper directly. It is internal to three public interfaces, each of which seam 3 already drives.
- **Size:** about +15 lines of helper, about −25 lines across the three files, and option 1's test.
- **Cost on the client:** about 50 to 100 bytes less raw on each page, since each page has two queues (its own and the notice band's) that become one. The cost to check is a new chunk. The helper is imported by modules on both kinds of page, so Rollup should put it in the chunk `keep-fresh.ts` and `notice-source.ts` already share. The implementer compares each built page's module requests and bytes before and after, as d4dcd2e and ticket 04 did. If it costs a request, the helper goes into `notice-source.ts` itself.
- **Regression risk:** low. The three queues are identical today, so the only risks are reordering the waiting consumers, or reconnecting consumers on a second start. Today a second start replaces the value but leaves connected consumers on the first value, and consumers guard against a second connect (`question-element.ts:131`).

### Option 3: one loading lifecycle module

- **Interface:**

  ```ts
  // design-system/src/loading-lifecycle.ts
  type Loading<State> =
    | { outcome: "loaded"; state: State }
    | { outcome: "failed" }
    | { outcome: "signed out" };

  export interface LoadingLifecycle {
    readonly loadedOnce: boolean; // the store's `checked`, the statuses' `loaded`
    readonly loadFailed: boolean;
    readonly signedOut: boolean;
    retry(): void; // reloads if the first load failed, then calls onRetry
    signOut(): void; // for the store's save path
    changed(): void; // tells listeners
    subscribe(listener: () => void): () => void;
  }

  export function startLoading<State>(hooks: {
    load(): Promise<Loading<State>>;
    loaded(state: State, first: boolean): "changed" | "unchanged"; // "unchanged" tells no one
    onSignOut?(): void; // the store loses its unsaved answers
    onRetry?(): void; // the store re-sends them
    onChange?(): void; // the store bumps `version`
  }): LoadingLifecycle;
  ```

  `startLoading` owns `loadInFlight`, the two notice flags, the listeners, the guard, the failed-before-first-load rule and the `keepFresh` call, and it starts the first load.

- **What moves:** `state.ts:215`, `231-235`, `262-268` (the flags), `373-394` (all but the `loaded` branch), `396-398`, `408`, `411` and `505-508`. `library-statuses.ts:99-133` and `146-149`. The store's `answers.notices` and the statuses' `notices` read the two flags from the lifecycle. The start queues stay separate (or take option 2), because the queue holds the store and the statuses, not the lifecycle.
- **Callers after:** `createStore` passes five hooks. It keeps `agreesWithPage` and `receive` inside its `loaded` hook, which returns `"unchanged"` on the agreeing first load (difference 1), and still calls `lifecycle.signOut()` from `send`. `startLibraryStatuses` passes `load` and a `loaded` hook that always returns `"changed"`. No consumer outside the two files changes.
- **Stopping listening:** the lifecycle owns the `keepFresh` listeners, so it would be the natural home for a `stop()`. But no page calls one, and ticket 07's triage rejected it. Tests keep `page-per-test.ts`.
- **Tests:** at seam 3, through the store and the statuses, with option 1's test added first so that both copies' rules are pinned before the merge. The lifecycle module gets no test of its own: testing it directly would mean testing past the two public interfaces.
- **Size:** about +70 lines of module, about −45 lines across the two files, and option 1's test.
- **Cost on the client:** each page swaps its ~15 inline lines for a generic module with five optional hooks. My estimate is +100 to +200 bytes raw and +50 to +100 bytes brotli on each artifact page and the Library page, to be measured as in option 2, including whether it costs a request. That runs against d4dcd2e's direction.
- **Regression risk:** moderate. All six differences above become hook contracts:
  - The agreeing first load must still tell no one and leave `version` alone.
  - A failed refresh must still tell listeners.
  - The store's Retry must keep its early return on sign-out, and still re-send saves on focus and online.
  - A save's sign-out must go through the same flag as a load's.
  - The statuses' in-flight guard must hold, and it's untested until option 1's test lands.
- **Depth:** shallow. The interface (five hooks, seven members) is about as large as the ~15 lines it hides. By the deletion test, removing it brings back 15 lines in two places, and those two places already diverge in four of the six rules' surroundings.

## Recommendation

**Option 2**, with option 1's test landing first in the same ticket.

- The lifecycle is cheaper to keep than to merge. Each copy is about 15 lines, and each page bundles only one, so merging saves no bytes and option 3 probably costs some. Its interface would be nearly as large as what it hides. The two copies agree on the rules and differ, deliberately, in what surrounds them, and option 3 would turn each of those differences into a hook contract. What the copies lack is a test for one rule in one copy, and option 1 adds it.
- The start queues are cheap to merge. The three are identical, and all three bundle on both kinds of page, so one helper removes real duplication at no behaviour risk and probably shaves a few bytes. It's also the only place a fix for the start queues outliving a test's page could go, if the owner wants one (question 3).
- The spec's other duplicated items are already merged: `keepFresh` and `NoticeSource` were in d4dcd2e.

If the owner would rather touch no product code at all, option 1 alone is a sound choice. The difference between 1 and 2 is tidiness, not stability.

## Questions for the owner

1. **Which option:** 1 (test only), 2 (test plus one start queue) or 3 (one loading lifecycle)? This blocks the implementation ticket's checklist.
2. **Only if option 3:** is about +50 to +100 bytes brotli on every artifact page and on the Library page acceptable, if measurement confirms it? The performance pass that produced d4dcd2e cut those bundles on purpose.
3. **The start queues outliving a test's page:** should a consumer that connects before its test's start be safe across tests in one file?
   - (a) Keep "start before you mount, or be alone in your file" as a convention, written into `docs/agents/test-seams.md` › seam 3.
   - (b) Key each queue to the page's `document`, a production change made only for the tests' sake, and one that ticket 07's triage avoided.

   I'd pick (a). Nothing trips the hazard today.

## What to build

Option 2 and convention (a), as the owner chose (see the 2026-12-15 decision below).

- [x] Seam 3, first and in a commit of its own: `library-statuses.test.ts` gets "returning to the Library while the statuses are loading asks the transport for them once", mirroring `store.test.ts:308`. Watch it fail with the statuses' in-flight guard removed, then restore the guard.
- [ ] (Dropped: see the closing comment.) One `pageStartQueue<Value>()` helper replaces the three hand-written start queues in `state.ts`, `library-statuses.ts` and `notice-source.ts`. The exported names `whenStoreStarts`, `whenLibraryStatusesStart`, `publishNoticeSource` and `whenNoticeSourceStarts` stay, so no consumer changes.
- [ ] (Dropped with the helper.) The helper keeps today's behaviour exactly: waiting consumers connect in the order they asked, and a second start replaces the value without reconnecting consumers already connected.
- [x] No built page gains a module request, and every built page's JS bytes, raw and Brotli, are equal or lower than before, compared page by page as `d4dcd2e` did. If the helper would cost a request, it goes into `notice-source.ts` itself.
- [x] `docs/agents/test-seams.md` › seam 3 states the convention: a test starts its store or statuses before mounting anything that waits for them, or is alone in its file, because the start queues keep their value in module state that outlives a test's page.
- [x] `pnpm check` passes.

## Comments

### 2026-12-15: filed

Filed by a design sub-agent of the orchestrator thread, from a reading of the code at `78ef611`. No product code changed.

**Unresolved:** questions 1 to 3 above, for the owner. They block only this ticket.

### 2026-12-15: the owner's decision

**Approved:** option 2 (option 1's test first, then one start queue for the three) and, for question 3, convention (a), written into `docs/agents/test-seams.md`. The owner answered "2,a" in the orchestrator thread on 2026-12-15. Option 3 isn't approved, and question 2 lapses with it. The checklist is under "What to build", and the status moves to `ready-for-agent`.

### 2026-12-15: the helper makes every page heavier in Brotli

Implemented on `t3/one-start-queue`, rebased onto `b2604b3`. Everything but the bytes item holds. The bytes item fails, and no shape of the helper I tried passes it, so the ticket stays `claimed` until the decision below.

**Commits:**

- `b8d427f` claims the ticket.
- `574737c` adds the seam-3 test alone. With the statuses' guard removed (`if (notices.signedOut) return;`), it failed with `expected 5 to be 3`. With the guard restored, it passes, along with the rest of `library-statuses.test.ts` (32 tests). It mirrors `store.test.ts:308` fully, ending with one more return to the tab once the held load is back, so a guard that never lets go fails too. That makes 3 loads, where the ticket's sketch said 2.
- `0b9c468` adds `design-system/src/page-start-queue.ts` and the three queues use it. The exported names stay, and the store and the statuses still publish their notice source before connecting their own waiters. The store tests pass (242).
- `8da6b72` writes convention (a) into `docs/agents/test-seams.md` › seam 3.

**The queue's behaviour at seam 3:**

- *The second start* is covered today, through every test file that starts more than one page. Making a second start keep the first value (`started ??= value`) fails 92 store tests.
- *The waiting order* is untested: reversing it (`unshift`) passes all 242. No outside caller can see it, since each consumer only subscribes to the value or renders from it. So I added no test, as `CODING_STANDARDS.md` › Tests asks.

**Bytes and requests:**

- *Method.* `b2604b3` and `0b9c468` were each built with `PUBLIC_STATE_TRANSPORT=http`, as CI deploys. For each of the 25 built pages, a script took the module scripts and modulepreloads in the HTML, followed their static imports, and summed raw and Brotli (q11 and q5) bytes. Dynamic imports were left out: they're unchanged, and they load only on interaction.
- *Result.* No page gains a request, and there is no new chunk (42 JS files before and after). Raw JS drops on every page with JS. Brotli JS rises on every page with JS:

| Pages | Requests | JS raw (B) | JS Brotli q11 (B) | JS Brotli q5 (B) |
| --- | --- | --- | --- | --- |
| `404.html` | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 |
| `index.html` (Library), `drafts/index.html` | 5 → 5 | 17985 → 17959 (−26) | 6851 → 6870 (+19) | 7282 → 7302 (+20) |
| `rsa-from-scratch/index.html` | 15 → 15 | 68978 → 68947 (−31) | 24520 → 24525 (+5) | 26066 → 26079 (+13) |
| 15 catalog state pages (`answered-elsewhere` … `visitor`) | 12 → 12 | 52712 → 52681 (−31) | 19191 → 19193 (+2) | 20462 → 20471 (+9) |
| `catalog/index.html` | 8 → 8 | 45623 → 45592 (−31) | 16111 → 16121 (+10) | 17202 → 17204 (+2) |
| `catalog/eye/index.html` | 7 → 7 | 43225 → 43194 (−31) | 15135 → 15144 (+9) | 16180 → 16177 (−3) |
| `catalog/short/index.html` | 6 → 6 | 42743 → 42712 (−31) | 14882 → 14891 (+9) | 15911 → 15908 (−3) |
| `catalog/many-questions/index.html` | 9 → 9 | 47982 → 47951 (−31) | 17102 → 17108 (+6) | 18264 → 18268 (+4) |
| `catalog/mepa/index.html`, `catalog/stage/index.html` | 11 → 11 | 68038 → 68007 (−31) | 23370 → 23386 (+16) | 24924 → 24926 (+2) |

**Why, file by file (raw / Brotli q11):**

- *`shared-core`.* Rollup puts the helper there, beside the notice band's queue, as the ticket expected. Every page loads that file, and it grows +29 / +17.
- *What it saves.* Replacing the store's inline queue saves −60 / −23 in `artifact-core`. Replacing the statuses' queue saves −55 / −2 in the `LibraryLayout` chunk: the inline queue compressed almost for free there, against code of the same shape.
- *Churn.* The other changed chunks move ±8 Brotli each, only because their import aliases were renamed.

**Shapes tried:**

1. *The ticket's object `{ start, whenStarted }`.* +44 raw on every page, since a minifier can't shorten property names.
2. *A `[start, whenStarted]` pair with the value in a wrapper.* −15 to −20 raw, but +23 Brotli on the Library and Drafts pages.
3. *The pair, with the value as its own started flag (`Value extends object`).* This is what's committed: the table above.

The queue is about 75 bytes inline, so the call and closure around a helper cost about as much as the duplicate it removes, and Brotli had already made the duplicate nearly free. The ticket's estimate of "50 to 100 bytes less raw" assumed a larger saving. `notice-source.ts` as the helper's home changes nothing here: the helper already lands in that module's chunk.

**Unresolved:** the owner, or the orchestrator that holds the decision, picks one of these. It blocks only closing this ticket.

1. Accept the bytes: −26 to −31 raw on every page with JS, and +2 to +19 Brotli (q11), +19 on the Library and Drafts pages. That needs the checklist's bytes item amended.
2. Drop `0b9c468` and close the ticket as option 1 plus convention (a). That's the test, the docs and `pnpm check`, with the start queues left hand-written, as the bytes item already requires. **Recommended**: the ticket called the difference between options 1 and 2 tidiness, and the bytes rule was the condition for option 2.

### 2026-12-15: handoff

Owner: the implementation sub-agent of orchestrator thread `11d25e9d-4a87-4999-ba7d-33fecc521dca`; no delegated agents.
Where: this worktree, `t3/one-start-queue`, on `b2604b3`; HEAD is this comment's commit.
Done: the test (red, then green), the helper, the convention and the bytes comparison above. The store tests pass; the full check runs next.
Partial: none. Findings: none.
Decisions: [the owner's decision](#2026-12-15-the-owners-decision); the unresolved choice in the comment above.
Running: none. Next: the choice above, then close the ticket. On choice 2, `git revert 0b9c468` (or drop it), tick the checklist and re-run the check on the closing commit.

### 2026-12-15: closed as option 1 and convention (a)

The orchestrator took choice 2 above. The bytes rule was the condition the owner approved option 2 on, and the helper fails it on every page with JS, so `0b9c468` was dropped from the branch and the start queues stay hand-written.

- **Landed:** the seam-3 test (`574737c`, red then green as above), so each loading rule now has a test for both copies, and convention (a) in `docs/agents/test-seams.md` › seam 3 (`daf9b03`).
- **Bytes:** no product code changed, so every built page is as it was.
- **Validation:** full `pnpm check` on this closing commit, with `applicability: current`.
- **Not done:** the one start queue. Should a later change make the three queues differ, or a fourth appear, the bytes trade above is the starting point.
