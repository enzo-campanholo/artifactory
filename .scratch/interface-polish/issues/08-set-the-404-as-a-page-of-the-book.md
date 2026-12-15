# 08: Set the 404 as a page of the book

Status: resolved
Blocked by: None (can start immediately)

Design-system work: run it in a local session with impeccable, after `PRODUCT.md` and `DESIGN.md`.

**Problem:** the 404 keeps the browser's look: the browser's sans, a blue link (the site's only hue), no running head, no rule, nothing of the world. Evidence: the phase A audit, item 7. The performance pass (`../../performance-pass/issues/01-performance-pass.md`) already dropped its unused preloads and styles, so it now loads only its HTML and the favicon (0.6 KB Brotli).

**What to build:** a 404 that reads as a page of this book and stays quiet: the running head's frame with the way back to the Library, the Display heading, one plain line in the site's voice, in English or Portuguese the way the site handles language, in ink on the ground in both themes. It must not give back what the performance pass won.

- [x] Running head over its 4px rule, the way back in it as on every page, and the Display heading, colours and sizes only from the tokens; no blue link. (The one line was dropped: see the closing comment.)
- [x] English and pt-BR, picked the way the site picks a page's language, with no layout shift; English without JavaScript.
- [x] Follows the theme this device chose, as every page does; light, dark and print checked.
- [x] No preloads, no body, math or code font; at most the frame's one Latin face, which a visitor from the site already has.
- [x] Bytes, and first paint, load and CLS on mobile (Slow 4G, 4× CPU) before and after, with the recipe of the performance pass; CLS stays 0.
- [x] Missing paths still answer 404 with this page, and the headers are unchanged (`noindex`, no long cache).
- [x] Works without JavaScript and prints.
- [x] No sideways scroll from 320 to 1920 px, at 100% and 200% text.
- [x] One h1, landmarks, a visible focus ring, contrast from the tokens.
- [x] Before and after shots at 320, 393, 1280 and 1920 px, light and dark, under `.look/404/` (untracked).
- [x] A seam-1 test on the built 404 that fails before and passes after.
- [x] DESIGN.md (and `.impeccable/design.json`) describe the 404.

## Comments

### 2026-12-15: approved and claimed

**Approved:** the owner asked, in the orchestrator thread on 2026-12-14, for a better interface that keeps its direction ([spec](../../stable-fast-better/spec.md), workstream 2). This is audit item 7 of the [spec's "interface, phase A" comment](../../stable-fast-better/spec.md#2026-12-14-interface-phase-a-audit-and-prototypes), delegated by the orchestrator to the design sub-agent on 2026-12-15. The owner confirmed that this work may change files outside `artifacts/`. Scope: this ticket's checklist only.

**Claimed** by the design sub-agent on branch `t3/404-page-redesign`.

### 2026-12-15: resolved

**The page.** `NotFoundLayout.astro` now draws the 404 in the Library's column: a running head holding only the way back (the arrow and "Library" / "Biblioteca", to `/`, the artifacts' `ArtifactBack` markup) over the 4px rule, with no eye, then the Display heading "Page not found" / "Página não encontrada", and nothing under it. Every colour, size and rule comes from the tokens; the link is ink with the 1.5px underline, and focus draws the 2px ink outline 3px out. `src/pages/404.astro` only renders the layout.

**Why one heading and no line under it.** The first build had a frame line under the heading ("There's no page at this address." / "Não há nenhuma página neste endereço."). Cold or revalidating, the 404 paints before Archivo arrives, and a heading that wraps in the fallback but not in Archivo moves the line under it: "Página não encontrada" at 393 px gave CLS 0.0048 on every run. `font-display: optional` kept CLS at 0, but Chrome then drew the heading in the fallback face on every run, cold and warm, on 4G as on Slow 4G (no preload, so the face is never at hand by the first paint), while still downloading the font. `font-display: block` shifted exactly as `swap` did, since hidden text still lays out. The only layout that can't shift without a preload or a paint hold puts the heading last, so the heading carries the message by itself, which also keeps the page quiet. English at 393 px with 200% text would have shifted the same way.

**Language.** The site sets a page's language from its artifact and `page.css` hides the other half of every `Bilingual` label; the 404 has no artifact, so an inline head script takes the first of English and Portuguese in `navigator.languages`, sets `lang="pt-BR"` and the Portuguese title before the first paint, and leaves English without JavaScript.

**Performance.** Styles are the tokens and `page.css` written into the page with `?inline`, so a missing address is one response, and no other page's stylesheet changes (same hashed CSS files on the Library and the artifact). The only font is the frame's Latin face, the same hashed file the Library and every artifact load (`archivo-latin-wdth-normal.oXvgVMDL.woff2`); no preload, and no body, math or code face is declared. A trial that copied only the needed base rules instead of all of `page.css` (7.6 KB HTML instead of 11.9 KB) made no measurable difference to first paint (220 → 232 ms, p = 0.30), so the page reuses `page.css` rather than copying it.

| 404 (Brotli 5) | Before (`493c0a7`) | After |
| --- | --- | --- |
| Cold (nothing cached) | 0.6 KB, 2 requests | 65.6 KB, 3 requests (HTML 3.3 KB, Archivo 62.1 KB, favicon 0.2 KB) |
| From the site (Archivo cached, revalidated with a 304) | 0.6 KB | 3.5 KB |
| The 404 before the performance pass | 126.7 KB, 5 requests | |

Speed, median of 15 interleaved runs, the performance pass's recipe (`.look/perf/verify/speed.ts`, headless Chromium 157). "Warm" visits the Library first with the HTTP cache on, and the local server answers `/_astro/*` as `wrangler dev` does (`public, max-age=0, must-revalidate`, ETag, 304):

| Profile | First paint | Load | Fonts ready | CLS |
| --- | --- | --- | --- | --- |
| Mobile, cold | 208 → 220 ms (+12) | 205 → 665 ms | 209 → 676 ms | 0 → 0 |
| Mobile, warm | 204 → 216 ms (+12) | 200 → 213 ms | 203 → 367 ms | 0 → 0 |
| Unthrottled, cold | 32 → 24 ms (p = 0.55) | 12.7 → 18.6 ms | 16.4 → 20.4 ms | 0 → 0 |
| Unthrottled, warm | 32 → 36 ms (p = 0.16) | 14.1 → 15.0 ms | 17.3 → 19.4 ms | 0 → 0 |

Mobile is Slow 4G (1.6 Mbps, 150 ms RTT) and 4× CPU at 393 × 852 @ 3×. First paint gives back 12 ms of the 400 the performance pass won; it is the cost of styling and laying out the page (style +3.4 ms, layout +4.6 ms at 4× CPU), not of its bytes. Cold load is the font's download; warm, it is one revalidation round trip. CLS is 0 in English and Portuguese at 320 and 393 px, cold and warm, on Slow 4G and 4G (`.look/404/cls.ts`), and the heading is drawn in Archivo on every one of those runs.

**The Worker.** `wrangler dev` on both builds: `/does-not-exist`, `/no/such/page/`, `/rsa-from-scratch/missing` and `/_astro/missing.js` answer `404 Not Found` with this page, `X-Robots-Tag: noindex` and `Cache-Control: public, max-age=0, must-revalidate`, header for header the same as before but for the ETag (`.look/404/worker-*.txt`).

**Validation** (untracked, under `.look/404/`):
- Shots, `before/` and `after/`: 320, 393, 1280 and 1920 px, light and dark; a stored dark choice on a light device and the reverse (each follows the choice); Portuguese at 320, 393 and 1280 px; without JavaScript (English, dark from the device); the link focused by keyboard at 393 and 1280 px; 320 px at 200% text; print from a dark device with a stored dark choice (light, the running head's rule and the heading, no link; `print-from-dark.pdf`).
- No sideways scroll from 320 to 1920 px in 20 px steps, at 16 px and 32 px default text (`facts.json`).
- `facts.json`: status 404; one h1; `header` and `main` landmarks; the link in ink (`rgb(17, 17, 17)` on white, 18.88:1), its cell 44 px high; focus `solid 2px` ink, 3px out; the only font loaded is Archivo's Latin face.
- Seam 1, `tests/check/library-and-question-manifest.test.ts`, "the 404": the way back in the running head and the heading in both languages with no eye; Portuguese chosen in the head for `pt-BR` and `fr-FR, pt-PT`, English for `en-GB, pt-BR` and `fr-FR`; Archivo the only face declared, its Latin file named, no stylesheet linked. Red on `493c0a7`'s 404 (3 of 4 failing: no way back, `en` for a Portuguese browser, no faces), green after. It replaces "has no eye on the 404".
- `pnpm check`, full, 0 failures, on `ee8ebad`, the Prettier fix after the commit that closes this ticket.

**Shared parts.** `tokens.css` and `page.css` are written into the 404 unchanged, and `ArtifactBack.astro` is reused unchanged, so the fix stays inside `NotFoundLayout`.

**Docs.** DESIGN.md: "The 404" under Navigation, the running head's one height including the 404's, and the 404's print; `.impeccable/design.json`: a "Not Found Page" component.

**Left undone.** The owner's follow-up on the performance pass ticket (a long `immutable` cache for `/_astro/*` on 200 responses only) would let a visitor from the site draw the 404 in Archivo without the 304 round trip; it is not part of this ticket.
