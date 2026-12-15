# 05: The Worker answers its own errors

Status: wontfix
Blocked by: None (can start immediately once triaged)

Source: [the 2026-12-14 survey](../spec.md), stability item S5.

**Problem:** nothing in `worker/index.ts`'s fetch handler catches. A failed fetch of Access's signing keys (`worker/access.ts:76-93`, which throws on a non-OK answer or a network error) or a D1 error escapes, and the Workers runtime answers with its own 500 page. The page's transports read any non-OK answer as failed, so the owner sees "Couldn't load your progress" and can retry, which is the right outcome. What's missing is the Worker choosing it: `CODING_STANDARDS.md` › Code puts error handling in the Worker's request handling.

**What to build, once triaged:** the fetch handler turns any error thrown while handling a request into a JSON error response (`{ error }`, 503 for a dependency that failed, 500 otherwise), and the transports' outcomes stay as they are.

- [ ] Seam 2: a request whose handling throws gets the Worker's JSON error, if the Worker test runtime can make a dependency fail; otherwise the closing comment records why it can't be tested.
- [ ] `pnpm check` passes.

## Comments

### 2026-12-14: filed

**Unresolved:** the owner decides how the Worker records the error it catches. Catching it hides it from Cloudflare's exception log, and ESLint forbids `console` outside the repo scripts. The options are a `console.error` in the Worker with an ESLint exception for `worker/`, or leaving errors uncaught as today (close as `wontfix`), since the page already reads the runtime's 500 as failed. This blocks only this ticket.

### 2026-12-15: closed as wontfix

**Approved:** the owner, relayed through another T3 thread, left the choice to the orchestrator. Leave errors uncaught. The page's transports already read the runtime's 500 as failed and offer a retry, so catching changes nothing anyone sees; it would only move the error out of Cloudflare's exception log and into a `console.error` that needs an ESLint exception for `worker/`. If a transport ever needs to tell a failed dependency (503) from a bug (500), reopen this with that caller.
