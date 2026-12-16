# 04: Cache hashed files for a year, only when they exist

Status: claimed
Blocked by: None (can start immediately)

**Problem:** every CSS, JS and font file under `/_astro/*` has its content hash in its name, so it could be cached for a year. Today it gets no such header, so a repeat visit revalidates or refetches them. [Ticket 01](01-performance-pass.md) added a year-long `immutable` header through `public/_headers` (`d2c0fe6`), then reverted it (`80938be`): Cloudflare applies `_headers` rules to 404 responses too, so a hashed file missing during a deploy would be cached as missing for a year. Ticket 01 left a long cache that applies only to 200 responses as **Deferred**, the owner's call.

**What to build:** `Cache-Control: public, max-age=31536000, immutable` on `/_astro/*` responses with status 200 only, and never on a 404 or any other status.

Today the Worker runs first only for `/api/*` (`wrangler.jsonc` › `assets.run_worker_first`), and static assets never reach it. Running it first for `/_astro/*` too would put a Worker invocation on every hashed-file request. Choose the mechanism that gives the header without that cost if one exists, and measure the cost if not.

- [ ] A 200 response for a `/_astro/*` file carries the year-long `immutable` header, and a 404 for a missing `/_astro/*` file doesn't, nor does any other status, shown under `wrangler dev`.
- [ ] Nothing else changes: other paths' headers stay as they are (`X-Robots-Tag` included), and the 404 page is still served.
- [ ] A test at an existing seam (`tests/worker`, or `tests/check` for the built config) fails if a 404 gets the header, or if a 200 loses it.
- [ ] No regression on a first visit: cold-cache timings for the Library, drafts, an artifact and the 404, on mobile and on desktop, match `main` within noise. If the Worker runs first for `/_astro/*`, this ticket records its added latency per request and the request count a page load adds.
- [ ] A repeat visit is measured: the hashed requests it makes before and after this change.
- [ ] `docs/agents/test-seams.md` says what the new test covers, if it adds a case.

## Comments

### 2026-12-16: approved

**Approved:** the owner agreed, in the orchestrator thread (`11d25e9d-4a87-4999-ba7d-33fecc521dca`) on 2026-12-16, to ticket 01's **Deferred** follow-up: a long cache for hashed files that applies only to 200 responses. This supersedes that deferral. The owner confirmed that this work may change files outside `artifacts/`. Scope: the Worker, `wrangler.jsonc`, `public/_headers`, their tests and docs. Not one byte may change in how a page looks or behaves. If no mechanism gives the header without a first-visit regression, stop and record the measurements here for the owner.

### 2026-12-16: claimed

Owner: an implementation sub-agent of the orchestrator thread (`11d25e9d-4a87-4999-ba7d-33fecc521dca`); no delegated agents. Where: branch `t3/long-cache-hashed-files`, from `main` at `3ad48c3`. An earlier worker's claim never reached a commit and its branch is gone, so this starts fresh.
