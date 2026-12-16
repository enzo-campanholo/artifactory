# 04: Cache hashed files for a year, only when they exist

Status: resolved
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

### 2026-12-16: stopped at the approval's stop condition, for the owner

Owner: the implementation sub-agent above; no delegated agents. Where: `t3/long-cache-hashed-files`. No platform file changed: this comment and the claim are the branch's only commits. Measured on `main` at `3ad48c3`'s build, under `wrangler dev` (wrangler 4.164.0), with headless Chrome 155, every comparison interleaved run by run. Scripts, raw runs and the prototype's diff: `.look/perf04/` in this worktree, and `/tmp/perf04/`.

**Result:** every mechanism found costs something on a first visit or leaves a 404 cacheable. The cheapest one adds about 3.5 ms to the 404 page's first byte on every profile, so per the [approval](#2026-12-16-approved) nothing was built.

**How Cloudflare decides, checked rather than recalled.** The asset router `wrangler dev` runs is `workers-shared`, the code Cloudflare's own asset Worker runs (`miniflare/dist/src/workers/assets/{router,assets}.worker.js`):

- `_headers` rules match the request's path whatever the status (`attachCustomHeaders` runs on every response the asset Worker makes: 200, 404 page, 304, 405, redirects). Under `wrangler dev` a `/_astro/*` rule gives `/_astro/missing.abc123.js` a 404 with `max-age=31536000, immutable`, as ticket 01 found.
- `_redirects` rules apply whether or not the file exists, and their responses take `_headers` too, so a redirect can't single out a missing file.
- Since `run_worker_first` is a list, a path that matches no asset is answered by `not_found_handling`, navigation or not (`canFetch`, `has_static_routing`). This agrees with the docs' "retain your `assets.not_found_handling` behavior". Without that list, only navigations would get the 404 page and other misses would reach the Worker. That would leave a navigation to a missing hashed file cached as a 404 for a year, and send a navigation to `/api/…` to the 404 page.
- Cloudflare applies no `_headers` rule to a response the Worker makes (docs, "Headers"). A Worker response to `/api/library` under `wrangler dev` carries no `X-Robots-Tag`.

**Mechanisms measured.**

- **B, the cheapest:** `/_astro/*` gets the year-long rule in `public/_headers`, `not_found_handling` becomes `"none"` with an `ASSETS` binding, and the Worker answers every non-`/api/` request that reaches it (a miss) with `/404` fetched through the binding, re-sent with status 404. That's 20 lines (`.look/perf04/prototype.diff`). A served hashed file never reaches the Worker. Against `main`, a 48-case header probe (GET, HEAD, POST, Range, `If-None-Match`, `Authorization`, `Sec-Fetch-Mode`, `/api`, `/apix`, deep and trailing-slash misses, redirects) differs only on existing `/_astro/*` files: their 200s, the 304 for a matching ETag and a POST's 405 gain the header. Every 404 is identical (status, headers, ETag, body, `X-Robots-Tag`). The 304 and 405 are the only statuses besides 200 that get it, and neither can come from a missing file. Cost: one Worker invocation, billable, on every 404.
- **W, the Worker first for `/_astro/*`:** it sets the header on 200s itself, at one Worker invocation for each hashed file: 8 for each load of the Library and drafts, 29 for `rsa-from-scratch`, 1 for the 404.
- **Floor:** a Worker that answers a miss with a fixed 404 and no binding call, to price the invocation alone.

Per request, unthrottled, median of 500 interleaved requests (`latency.json`):

| Path | `main` | B | Floor | W |
| --- | --- | --- | --- | --- |
| a hashed JS / CSS / WOFF2 | 5.68 / 5.37 / 5.18 ms | 5.62 / 5.43 / 4.96 | 5.44 / 5.18 / 4.84 | **8.86 / 7.97 / 7.72** |
| a missing `/_astro/` file | 6.60 | **9.67** | 7.48 | 9.14 |
| the 404 page | 6.94 | **9.91** | 7.91 | 7.21 |
| Library / `rsa-from-scratch` | 4.31 / 9.17 | 4.48 / 9.18 | 4.49 / 9.17 | 4.37 / 9.21 |

First visit, cold cache, `main` against B, median of 25 interleaved runs each, Mann–Whitney p (`timing-25.json`). Mobile is 393×852 at 3×, 150 ms RTT, 1.6 Mbps and 4× CPU; desktop is 1920×1080, 40 ms RTT and 10 Mbps; unthrottled is desktop with no throttling. Requests, hashed requests and statuses are the same on every page.

| Page, profile | TTFB | FCP = LCP | DCL | Load |
| --- | --- | --- | --- | --- |
| Library, mobile | 5.5 → 5.6 (p 0.63) | 564 → 568 (0.27) | 574 → 574 | 736 → 736 |
| Library, desktop | 5.0 → 5.2 (0.57) | 192 → 188 (0.18) | 162 → 162 | 169 → 170 |
| Library, unthrottled | 5.1 → 5.5 (0.84) | 52 → 52 | 47 → 48 | 48 → 48 |
| drafts, mobile | 5.4 → 5.6 (0.72) | 556 → 556 | 567 → 567 | 736 → 735 |
| drafts, desktop | 4.9 → 5.0 (0.32) | 192 → 192 | 161 → 162 | 170 → 172 (0.22) |
| drafts, unthrottled | 5.0 → 5.2 (0.86) | 48 → 48 | 47 → 45 | 48 → 46 (0.15) |
| `rsa-from-scratch`, mobile | 6.9 → 7.0 (0.95) | 1756 → 1756 | 1573 → 1575 | 2871 → 2876 (0.45) |
| `rsa-from-scratch`, desktop | 6.1 → 6.4 (0.13) | 448 → 444 (0.41) | 387 → 386 | 619 → 621 (0.22) |
| `rsa-from-scratch`, unthrottled | 6.3 → 6.4 (0.59) | 256 → 260 (0.11) | 167 → 169 (0.03) | 243 → 245 (0.06) |
| **404, mobile** | **5.9 → 9.7 (p < 0.001)** | 220 → 220 (0.12) | 210 → 215 (0.38) | 670 → 672 (0.50) |
| **404, desktop** | **5.6 → 9.4 (p < 0.001)** | 72 → 72 (0.94) | 59 → 58 (0.75) | 163 → 162 (0.63) |
| **404, unthrottled** | **5.5 → 9.0 (p < 0.001)** | **28 → 40 (p < 0.001)** | **15.5 → 19.2 (p < 0.001)** | **28 → 32 (p < 0.001)** |

On the Library, drafts and the artifact, B matches `main` within noise: the artifact's unthrottled DCL (+1.1%, p 0.03) is one of 60 comparisons, its page bytes and requests are unchanged, and none of them reaches the Worker. The 404's first byte is about 3.5 ms later on every profile, and with no throttling its paint and load follow. Most of that is the binding's second trip through the asset Worker (B against Floor); the invocation alone is about 1 ms.

Repeat visit, desktop profile, median of 7 interleaved runs (`repeat.json`). Each cell is hashed requests sent to the server → their result, then load:

| Visit | `main` | B |
| --- | --- | --- |
| Library again | 8 sent → 8 × 304 (1.8 KB), load 165 ms | 0 sent (8 from cache), load 77 ms |
| drafts again | 8 → 8 × 304, 160 ms | 0, 74 ms |
| `rsa-from-scratch` again | 29 → 29 × 304 (6.5 KB), 383 ms | 0, 246 ms |
| 404 again | 1 → 1 × 304, 104 ms | 0, 58 ms |
| Library, then `rsa-from-scratch` | 29 → 6 × 304 + 23 × 200, 595 ms | 23 → 23 × 200 (6 from cache), 547 ms |

These are `wrangler dev` timings on this machine. In production the asset Worker and the Worker's invocation cost different amounts, and measuring that belongs to the private copy.

**Unresolved:** the owner decides; the answer blocks any change to the Worker, `wrangler.jsonc` or `public/_headers` for this ticket. The options:

1. **B as measured:** repeat visits make no hashed requests, and the 404 pays about 3.5 ms (locally) to its first byte and one billable invocation per 404. It contradicts "no first-visit regression" on the 404 alone.
2. **W:** the 404 unchanged within about 0.3 ms, but about 3 ms and an invocation on every hashed file of every first visit. Ruled out by the same rule, on every page.
3. **Outside this ticket's scope:** a zone-level Response Header Transform Rule on Cloudflare matching `starts_with(http.request.uri.path, "/_astro/") and http.response.code eq 200` would touch no Worker. It is account configuration the repo doesn't hold, and neither `wrangler dev` nor the docs read here show whether it runs on a Worker's static-asset responses; it would need checking on the deployed site, from the private copy.
4. **Leave it deferred,** as ticket 01 did.

The checklist stays unticked: nothing was built.

### 2026-12-16: handoff

Owner: the implementation sub-agent above; delegated agents none.
Where: this worktree, `t3/long-cache-hashed-files`, HEAD `b88c8a9` plus this comment; not pushed.
Done: the measurements above; no platform change. Check: the full `pnpm check` runs on this comment's commit next.
Partial: none. Findings: none due.
Decisions: [approved](#2026-12-16-approved); unresolved, the owner's choice among the options [above](#2026-12-16-stopped-at-the-approvals-stop-condition-for-the-owner), which blocks any platform change for this ticket.
Running: none. Next: the owner chooses an option; on B, apply `.look/perf04/prototype.diff`, add its tests and docs, and rebuild.

### 2026-12-16: the owner's decision

**Approved:** the owner chose option 3, in the orchestrator thread (`11d25e9d-4a87-4999-ba7d-33fecc521dca`) on 2026-12-16: a zone-level Cloudflare rule. That supersedes the **Unresolved** above. The Worker, `wrangler.jsonc` and `public/_headers` stay as they are, so no page changes on a first visit. The site's route is a Workers custom domain (`wrangler.jsonc` › `routes`), and a custom domain needs its zone on Cloudflare, so the zone exists.

**For the owner (ready-for-human):** open the domain itself in the dashboard, not the account home. Its sidebar has Rules › Overview, which <https://dash.cloudflare.com/?to=/:account/:zone/rules/overview> also opens after you pick the account and domain. Then choose Create rule › Response Header Transform Rule:
- **Expression:** `(starts_with(http.request.uri.path, "/_astro/") and http.response.code eq 200)`.
- **Action:** *Set static*, header `Cache-Control`, value `public, max-age=31536000, immutable`. *Set*, not *Add*, replaces the asset server's own `Cache-Control`.

**To check it on the deployed site,** from the private copy, with a hashed file named in any page's HTML:
- `curl -sI https://<domain>/_astro/<a-real-file>` shows `cache-control: public, max-age=31536000, immutable`.
- `curl -sI https://<domain>/_astro/missing.abc12345.js` shows status 404 and a `cache-control` without `immutable`.

If a transform rule doesn't reach responses served by Workers static assets on a custom domain, which only the deployed site can show, the check above says so. The ticket then stays deferred, as option 4.

**Not done:** `pnpm probe` doesn't check the header. Adding it would catch the rule being lost, and is a later ticket if the owner wants one.

### 2026-12-16: resolved

The owner added the zone's Response Header Transform Rule as the decision above gives. The orchestrator then checked the deployed site with `curl` on 2026-12-16:

- **Hashed files:** all 19 `/_astro/` files that `rsa-from-scratch`'s page names (fonts, CSS, JS) answer 200 with `cache-control: public, max-age=31536000, immutable`, to HEAD and to GET.
- **A missing hashed file:** `/_astro/missing.abc12345.js` and a misspelt real name answer 404 with the asset server's own `cache-control: public, max-age=0, must-revalidate`, so a missing file isn't cached.
- **A revalidation:** a 304 keeps the asset server's header. That's harmless, since a browser that got the 200 never asks again.
- **Other paths:** a page (`/rsa-from-scratch/`) keeps `public, max-age=0, must-revalidate`, `x-robots-tag: noindex` is still on every path checked, and a closed path still redirects to Access.

Nothing in the repo changed for it, so first visits are as on `main`. This ticket's checklist was written for a change in the repo. Its header items are met by the rule, as checked above. Its test, timing and docs items don't apply to a zone setting.

**Not done:** `pnpm probe` doesn't check the header, so nothing would notice the rule being removed. That's a later ticket if the owner wants one.
