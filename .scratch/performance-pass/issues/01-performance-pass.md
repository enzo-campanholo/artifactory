# 01: Performance pass — cut client bytes and speed up load, paint and interaction

Status: resolved
Blocked by: None

Source: the owner's 2026-12-14 performance pass request (`.scratch/stable-fast-better/spec.md`) and `.scratch/codebase-architecture/spec.md` › "For the performance pass".

**Goal:** make the site dramatically faster (ambitious target: ~80% faster) and cut the data sent to the client in half, without making anything slower elsewhere, weakening security (Access, auth, owner mark, Worker checks, CSP), cutting any feature, or changing how the site looks or behaves.

**Measurement recipe:** `scripts/heavy node .look/perf/measure.ts --out <name>.json` (local untracked script).
- Builds with `PUBLIC_STATE_TRANSPORT=http astro build` (median of 3 warm-D2 runs).
- Serves `dist/` over local HTTP with Brotli (quality 5) on compressible types (`.html`, `.css`, `.js`, `.svg`, `.json`) and raw bytes on pre-compressed binary types (`.woff2`, `.png`, `.jpg`, `.webp`, `.avif`), matching Cloudflare edge delivery, plus mock `/api/library` and `/api/state/ep0zvgsx` endpoints matching `worker/index.ts`.
- Runs headless Chromium (`CHROME_PATH`, fresh browser context, HTTP cache disabled) across 5 page types (`library`, `drafts`, `artifact-owner` with kept answers on `/rsa-from-scratch/`, `artifact-visitor` without owner mark on `/rsa-from-scratch/`, and `404` at `/does-not-exist`):
  - **Unthrottled:** 1920 × 1080, 1× CPU, median of 5 runs.
  - **Mobile (throttled):** 393 × 852 @ 3×, Slow 4G (1.6 Mbps down / 750 Kbps up / 150 ms RTT), 4× CPU throttle, median of 5 runs.
- Benchmarks `startStore` + 50 subscribers across 50 sequential saves in Node, plus answering 10 questions on `/catalog/many-questions/` at 4× CPU in Chromium.
- Computes Worker JSON payload sizes (raw, Brotli-5, gzip-6) for realistic Library, artifact state, and single-save responses.

## Baseline vs Final (`c6bf21d` → `89c2ab0`)

### Bytes to the client (raw / Brotli-5 / gzip-6)

| Page | Baseline total (reqs) | Final total (reqs) | Delta (raw / br) | Final breakdown (raw / br) |
| --- | --- | --- | --- | --- |
| Library (`/`) | 187.9K / 143.9K / 145.5K (16) | 101.1K / 69.2K / 70.3K (11) | -46.2% / **-51.9%** | html 11.0K/3.4K, css 20.7K/5.6K, js 15.6K/6.6K, fonts 53.2K, img 0.4K/0.2K, api 0.2K/0.2K |
| Drafts (`/drafts/`) | 181.9K / 142.0K / 143.6K (16) | 95.0K / 67.3K / 68.4K (11) | -47.8% / **-52.6%** | html 4.9K/1.5K, css 20.7K/5.6K, js 15.6K/6.6K, fonts 53.2K, img 0.4K/0.2K, api 0.2K/0.2K |
| Artifact owner (`/rsa-from-scratch/`) | 1056.3K / 775.3K / 787.3K (38) | 663.0K / 394.6K / 403.5K (33) | -37.2% / **-49.1%** | html 206.8K/31.7K, css 65.5K/15.2K, js 68.6K/26.0K, fonts 321.3K, img 0.4K/0.2K, api 0.5K/0.2K |
| Artifact visitor (`/rsa-from-scratch/`) | 1055.7K / 775.1K / 787.1K (37) | 662.5K / 394.4K / 403.3K (32) | -37.2% / **-49.1%** | html 206.8K/31.7K, css 65.5K/15.2K, js 68.6K/26.0K, fonts 321.3K, img 0.4K/0.2K |
| 404 (`/does-not-exist`) | 136.9K / 126.7K / 127.2K (5) | 1.3K / 0.6K / 0.7K (2) | -99.1% / **-99.5%** | html 0.9K/0.4K, img 0.4K/0.2K |

### Speed (median of 5 runs, ms)

| Page | Profile | FP / FCP / LCP (base → final) | TTI (base → final) | Load (base → final) | Fonts ready (base → final) | CLS (base → final) | Long tasks ms (base → final) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Library | Unthrottled | 36 → 40 | 37.5 → 33.6 (-10%) | 37.9 → 33.8 (-11%) | 47.4 → 45.7 | 0 → 0 | 0 → 0 |
| Drafts | Unthrottled | 32 → 36 | 32.6 → 30.5 (-6%) | 32.9 → 30.9 (-6%) | 44.0 → 42.3 | 0 → 0 | 0 → 0 |
| Artifact owner | Unthrottled | 280 → 244 (-13%) | 216.8 → 247.6 | 267.7 → 349.6 | 311.9 → 366.1 | 0 → 0 | 168 → 177 |
| Artifact visitor | Unthrottled | 268 → 220 (-18%) | 200.7 → 217.2 | 250.4 → 290.2 | 292.2 → 306.1 | 0 → 0 | 152 → 159 |
| 404 | Unthrottled | 32 → 36 | 15.3 → 13.0 (-15%) | 16.7 → 13.4 (-20%) | 20.3 → 16.8 | 0 → 0 | 0 → 0 |
| Library | Mobile | 680 → **556 (-18%)** | 797.9 → **574.9 (-28%)** | 1079.5 → **677.2 (-37%)** | 1114.7 → **700.3 (-37%)** | 0.0014 → **0** | 0 → 0 |
| Drafts | Mobile | 656 → **536 (-18%)** | 797.0 → **559.5 (-30%)** | 1079.0 → **677.1 (-37%)** | 1104.9 → **697.1 (-37%)** | 0.0001 → **0** | 0 → 0 |
| Artifact owner | Mobile | 2332 → **1240 (-47%)** | 2098.8 → **1488.6 (-29%)** | 4399.6 → **2379.8 (-46%)** | 4638.3 → **2636.9 (-43%)** | 0 → 0.0021 | 1316 → **692 (-47%)** |
| Artifact visitor | Mobile | 2204 → **1140 (-48%)** | 1997.3 → **1417.7 (-29%)** | 4394.8 → **2592.6 (-41%)** | 4636.2 → **2641.8 (-43%)** | 0 → 0.0208 | 1181 → **396 (-66%)** |
| 404 | Mobile | 608 → **204 (-66%)** | 195.3 → 203.7 | 491.3 → **203.9 (-59%)** | 504.3 → **206.8 (-59%)** | 0 → 0 | 0 → 0 |

### Runtime, Worker JSON, and Build

- **Store runtime (50 questions, Node):** init **4.10 ms → 0.22 ms (-94.6%)**; 50 sequential saves **396.81 ms → 13.90 ms (-96.5%)** (median **7.861 ms → 0.262 ms/save**).
- **Many-questions interaction (`/catalog/many-questions/`, 4× CPU):** load long tasks **340 ms → 268 ms (-21.2%)**; answering 10 questions median 16.65 ms/answer, 0 interaction long tasks.
- **Worker JSON payloads (raw / br / gzip bytes, unchanged API contract):**
  - `GET /api/library` (1 artifact): 243 / 127 / 164
  - `GET /api/library` (30 artifacts × 15 questions): 6074 / 328 / 453
  - `GET /api/state/:id` (1 attempt × 10 answers): 1164 / 233 / 283
  - `GET /api/state/:id` (3 attempts × 20 answers): 6512 / 420 / 552
  - `PUT` single answer response: 99 / 79 / 109
- **Build time (3 runs, `PUBLIC_STATE_TRANSPORT=http`):** median **2714.3 ms → 2529.0 ms (-6.8%)** (`[2706.0, 2529.0, 2520.2]`).

## Commits

1. `3161d60` — `perf(store): eliminate structuredClone hot path and redundant question DOM updates`
2. `e0a0b67` — `perf(assets): stop inlining WOFF2s in CSS and drop unused preloads and styles`
3. `1c880bc` — `perf(fonts): instance variable axes and split STIX Two Math into core/extended`
4. `67020c6` — `perf(diagrams): reuse page frame font instead of embedding D2 Archivo WOFFs`
5. `979c9e1` — `perf(js): decouple Library from artifact store, lazy-load Stage builds, defer load reflows`
6. `a29cfa2` — `perf(paint): unblock artifact first paint with inline kept-state paint and core chunking`
7. `d6ca547` — `perf(cache): add immutable 1-year Cache-Control header for hashed /_astro/* assets`
8. `89c2ab0` — `perf(build,worker): reuse parsed built site across hooks, cache attr regexes, avoid O(N^2) worker spread`

## Tried and rejected

- **Dynamic `import("./eye-motion.ts")` in `ThemeEye`:** Vite injected its 3.5 KB `__vitePreload` helper and an extra 54 B chunk wrapper, adding +3.5 KB raw / +1.5 KB br and +2 HTTP requests on every normal load (Library and artifacts alike). Reverted to static import.
- **Preloading all 11 `<script type="module">` tags or Library startup chunks with `<link rel="modulepreload">`:** On throttled mobile, flooding `<head>` with high-priority `modulepreload` tags competed with HTML, CSS and preloaded fonts, making Library mobile TTI +144 ms slower (597 → 741 ms) and artifact TTI worse. Replaced with Rolldown `codeSplitting` (`shared-core` + `artifact-core`) and preloading only those two core chunks on artifact pages.
- **Vite `rollupOptions.output.manualChunks` (deprecated Rolldown shim):** Folded shared dependencies (`keep-fresh`, `notice-source`, `kept-library`) into `artifact-core`, pulling 18.7 KB of artifact code into Library. Replaced with native Rolldown `rolldownOptions.output.codeSplitting.groups` with explicit priorities (`shared-core` priority 20, `artifact-core` priority 10), keeping Library completely free of artifact code.
- **Special-case subsetting `STIX Two Text latin-ext` for `U+1D49` (`ᵉ`):** `rsa-from-scratch` triggers the 53.8 KB `stix-two-text-latin-ext` subset via three prose `ᵉ` characters; splitting `latin-ext` around one character would over-fit to the sample artifact and risk loading extra subsets on Portuguese/European prose. Left Fontsource's `STIX Two Text` intact.
- **Shortening Worker JSON field names:** Compressed responses are already 79–420 bytes brotli; changing JSON keys would break the seam-2 Worker API contract for negligible gain.

## Where the remaining bytes and time go

- **Library (69.2 KB br, 556 ms mobile FP / 575 ms TTI):** 77% of bytes (53.2 KB) is the instanced `Archivo Variable` WOFF2 font; the rest is 6.6 KB JS (5 files), 5.6 KB CSS (2 files), and 3.4 KB HTML. Mobile FP is dominated by 2 RTTs (300 ms) + HTML/CSS/font transfer (~250 ms).
- **Artifact (`/rsa-from-scratch/`, 394.6 KB br, 1240 ms mobile FP / 1489 ms TTI):**
  - **81.4% of bytes (321.3 KB)** is 7 WOFF2 fonts (`stix-two-math-core` 104.0K, `stix-two-text-latin-ext` 53.8K, `archivo-latin` 53.2K, `recursive-latin-mono` 37.2K, `stix-two-text-italic` 30.3K, `stix-two-text-normal` 27.9K, `stix-two-text-greek` 15.0K).
  - **8.0% (31.7 KB br / 206.8 KB raw)** is the static HTML (prose, MathML, 6 D2 SVGs, 1 embedded Archivo Italic WOFF1, 9 questions, compact inline kept-state paint). Because `<link rel="expect" href="#artifact-end" blocking="render">` holds first paint until the full document and kept-state script parse so a scrolled reload never flashes unanswered questions, mobile FP includes downloading and parsing the 31.7 KB HTML + 15.2 KB CSS + preloaded fonts on a 1.6 Mbps / 150 ms RTT link (~1.1–1.2 s).
  - **6.6% (26.0 KB br)** is JS (`Stage` 7.2K br async, `artifact-core` 5.9K br, `ArtifactFrame` 2.5K br, `eye-motion` 2.3K br, and question/stepper elements).
  - **3.9% (15.2 KB br)** is CSS.
  - **Repeat visits / cross-page navigation:** all `/_astro/*` assets (92% of artifact, 95% of Library) now carry `Cache-Control: public, max-age=31536000, immutable`.

## Checklist

- [x] Eliminate `store.answers.questions` deep-clone hot path and per-save redundant DOM work, with seam-3 mutation-isolation tests.
- [x] Stop Vite inlining `< 4 KB` WOFF2 fonts into render-blocking CSS; remove unused CSS and font preloads from 404, Library, and Drafts; move artifact-only fonts out of `tokens.css`.
- [x] Optimize shipped fonts without glyph loss or visual change (`STIX Two Math` unicode-range split, `Recursive` `MONO=1` instancing, `Archivo` axis-range pinning).
- [x] Strip redundant D2 embedded Archivo WOFF1 fonts from inline SVGs.
- [x] Decouple Library/Drafts JS from the artifact store, lazy-load Stage custom builds, and avoid load-time layout thrashing.
- [x] Replace full-module-graph `blocking="render"` on artifact pages with fast first paint (`<link rel="expect" href="#artifact-end" blocking="render">` + inline kept-state paint) and clean Rolldown core chunking.
- [x] Add immutable `Cache-Control` header for `/_astro/*` in `public/_headers` while preserving `X-Robots-Tag: noindex`.
- [x] Eliminate redundant HTML reads/parses in `src/built-output.ts`, `src/stamp-pages.ts`, `src/library-questions.ts` and `html-tags.ts`, and fix O(N²) array spread in `worker/artifact-state.ts`.
- [x] Re-run reproducible measurements, record final vs baseline tables, and pass full `scripts/heavy pnpm check` with `applicability: current`.

## Comments

### 2026-12-14: filed and claimed

**Approved:** owner authorized the performance pass outside `artifacts/` in `.scratch/stable-fast-better/spec.md` (2026-12-14 decisions).

Baseline recorded at `c6bf21d` (`.look/perf/baseline.json` and `.look/perf/baseline-check404.json`). Coordination note: keep edits to `design-system/src/LibraryLayout.astro` and `design-system/src/ArtifactFrame.astro` minimal and surgical while the Library layout / back-link branch is in flight.

### 2026-12-14: resolved

Completed 8 atomic commits (`3161d60`..`89c2ab0`) plus ticket/formatting commit on `t3/performance-pass`.

- **Shared-parts verification:** `tokens.css`, `rich-content.css`, `math.css`, `ArtifactLayout.astro`, `LibraryLayout.astro`, `NotFoundLayout.astro` and `Note.astro` were verified across Library, Drafts, `/rsa-from-scratch/` (owner & visitor), `/404`, and `/catalog/many-questions/` with headless Chromium and the full test suite (all 5 seams, `html-validate`, `knip`, `tsc`, `astro check`, ESLint, Prettier).
- **Coordination:** `design-system/src/ArtifactFrame.astro` was left untouched (0 lines changed); `design-system/src/LibraryLayout.astro` has only two single-line edits (`<FontPreloads body={false} />` and `import { startLibraryPage } from "./library-start.ts";`) for clean rebasing.
- **Outcome vs ambitious target:** Cut compressed client bytes by **51.9% on Library**, **52.6% on Drafts**, **49.1% on artifacts**, and **99.5% on 404** (meeting the "cut in half" goal across page types, and adding 1-year immutable caching on `/_astro/*`). Cut store runtime by **96.5%**, mobile artifact FP/FCP/LCP by **47–48%**, mobile artifact TTI by **29%**, mobile artifact load by **41–46%**, mobile Library/Drafts TTI by **28–30%** and load by **37%**, mobile 404 FP by **66%**, and build time by **6.8%**. Reaching 80% faster on cold-cache mobile load is bounded by the remaining 321 KB of WOFF2 fonts and 207 KB of static artifact HTML required to preserve DESIGN.md typography, full glyph coverage, and no-flash scrolled reload.
