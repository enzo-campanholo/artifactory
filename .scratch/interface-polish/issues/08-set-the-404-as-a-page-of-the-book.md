# 08: Set the 404 as a page of the book

Status: claimed
Blocked by: None (can start immediately)

Design-system work: run it in a local session with impeccable, after `PRODUCT.md` and `DESIGN.md`.

**Problem:** the 404 keeps the browser's look: the browser's sans, a blue link (the site's only hue), no running head, no rule, nothing of the world. Evidence: the phase A audit, item 7. The performance pass (`../../performance-pass/issues/01-performance-pass.md`) already dropped its unused preloads and styles, so it now loads only its HTML and the favicon (0.6 KB Brotli).

**What to build:** a 404 that reads as a page of this book and stays quiet: the running head's frame with the way back to the Library, the Display heading, one plain line in the site's voice, in English or Portuguese the way the site handles language, in ink on the ground in both themes. It must not give back what the performance pass won.

- [ ] Running head over its 4px rule, the way back in it as on every page, the Display heading and one line, colours and sizes only from the tokens; no blue link.
- [ ] English and pt-BR, picked the way the site picks a page's language, with no layout shift; English without JavaScript.
- [ ] Follows the theme this device chose, as every page does; light, dark and print checked.
- [ ] No preloads, no body, math or code font; at most the frame's one Latin face, which a visitor from the site already has.
- [ ] Bytes, and first paint, load and CLS on mobile (Slow 4G, 4× CPU) before and after, with the recipe of the performance pass; CLS stays 0.
- [ ] Missing paths still answer 404 with this page, and the headers are unchanged (`noindex`, no long cache).
- [ ] Works without JavaScript and prints.
- [ ] No sideways scroll from 320 to 1920 px, at 100% and 200% text.
- [ ] One h1, landmarks, a visible focus ring, contrast from the tokens.
- [ ] Before and after shots at 320, 393, 1280 and 1920 px, light and dark, under `.look/404/` (untracked).
- [ ] A seam-1 test on the built 404 that fails before and passes after.
- [ ] DESIGN.md (and `.impeccable/design.json`) describe the 404.

## Comments

### 2026-12-15: approved and claimed

**Approved:** the owner asked, in the orchestrator thread on 2026-12-14, for a better interface that keeps its direction ([spec](../../stable-fast-better/spec.md), workstream 2). This is audit item 7 of the [spec's "interface, phase A" comment](../../stable-fast-better/spec.md#2026-12-14-interface-phase-a-audit-and-prototypes), delegated by the orchestrator to the design sub-agent on 2026-12-15. The owner confirmed that this work may change files outside `artifacts/`. Scope: this ticket's checklist only.

**Claimed** by the design sub-agent on branch `t3/404-page-redesign`.
