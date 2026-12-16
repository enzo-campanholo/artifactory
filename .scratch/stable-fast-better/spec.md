# Stable, fast and better: the 2026-12-14 orchestration

Status: resolved

The owner asked, in the orchestrator thread on 2026-12-14, for three workstreams run asynchronously by an orchestrator session:

1. **Stable and fast.** An architecture and stability pass with `improve-codebase-architecture` (Opus 5.5, high), then a performance pass (Neon 4, high, verified by Opus 5.5) with an ambitious target: about 80% faster and half the bytes sent to the client, without weakening security, cutting a feature or changing how the site looks.
2. **A better interface** that keeps the Russian-maths-textbook direction, using impeccable and the interfaces.dev skills. Known pain points: the Library lists every artifact; "To revisit" sits low on the page; on a phone the way back to the Library is only at the top (`.scratch/back-to-the-library/`).
3. **Faster checks** (Neon 4, high), so every agent's tests, lint and type checks run faster: `.scratch/faster-checks/`.

## Comments

### 2026-12-14: decisions

**Approved:** the owner asked for all three workstreams, changes outside `artifacts/` included, in the orchestrator thread on 2026-12-14. Reviews may use GPT 6.3 Astra (medium or high) as well as Opus 5.5; Opus 5.5 verifies Neon 4's work.

**Approved (landing):** verified work merges into local `main` only. Nothing is pushed until the owner says to push.

**Approved (Library):** the Library's new shape is prototyped as several variants for the owner to pick from. It is not grouped by subject.

**Unresolved:** architecture tickets 05 (Worker error logging) and 07 (how a test stops a store) wait on the owner; see their comments. Nothing else waits on them.

### 2026-12-14: interface, phase A (audit and prototypes)

Done on branch `t3/design-audit-library-prototypes`. The Library and back-link variants wait on the owner's pick: see `.scratch/library-front-page/issues/01-a-library-that-fits-thirty-artifacts.md` and `.scratch/back-to-the-library/issues/01-reach-the-library-from-deep-in-an-artifact.md`. A sweep from 320 px to 1920 px found no sideways scroll on any page. Beyond the three pain points, the audit ranks these, each with its evidence on the local comparison page (`.look/ui-audit/compare.html`, section 3):

1. On a phone, the folded contents and the contents sheet set section titles in Archivo at 400, which the Frame and Copy Rule forbids (`.artifact-sections` sets no weight; `.attempts-none` neither).
2. At 320 px the artifact's running head breaks onto two lines, as the size wraps under the back link.
3. D2 connectors bend with round elbows (`S` curves), against the Square Corner Rule; `d2-board.ts` squares outlines only.
4. On a phone, step captions in the book face are set at 1.25 leading (`page.css` `.step-where`), which reaches Stepper and Stage.
5. The end of an artifact offers no way back to the Library.
6. Prose leaves single words on last lines, with no `text-wrap: pretty` on paragraphs.
7. The 404 keeps the browser's look, with the site's only blue link, and preloads two fonts it never uses.
8. A drafts page with three rows shows a subject filter.
9. At 1280 px some lines of prose run to about 89 characters; the measure is DESIGN.md's to change.

None of these has a ticket yet; phase B files the ones the owner wants.

### 2026-12-15: the design-system skills

**Deferred:** `better-design-system` and `setup-design-system` aren't installed. Checked on 2026-12-15: neither is in `github.com/jakubkrehel/skills` at its head (`f8457b0`, 17 skills) or on its skills.sh registry page, and both interfaces.dev pages give the install command only to magazine readers. Every other interfaces.dev skill is installed and in use. Installing these two needs the owner's reader command.

### 2026-12-16: closed

**Result:** all three workstreams are done, merged into local `main` and not pushed.

1. **Stable and fast:** every ticket in `.scratch/codebase-architecture/` and `.scratch/performance-pass/` is resolved, except two the owner agreed to leave as `wontfix`: architecture 05 (Worker error logging) and performance 03 (a base set in the math cut).
2. **A better interface:** phase B filed each of the phase A audit's nine items, and each is resolved:
   - item 1: interface-polish 01;
   - item 2: interface-polish 02;
   - item 3: interface-polish 03;
   - item 4: interface-polish 04;
   - item 5: back-to-the-library 01. The owner then dropped the end-of-page link, so the way back stays inside Contents (that ticket's 2026-12-15 comment);
   - item 6: interface-polish 05;
   - item 7: interface-polish 08;
   - item 8: interface-polish 06;
   - item 9: interface-polish 07.

   The Library's new shape and the way back, which phase A prototyped, are resolved in `library-front-page` 01 and `back-to-the-library` 01.
3. **Faster checks:** every ticket in `.scratch/faster-checks/` is resolved.

This supersedes the 2026-12-14 **Unresolved** on architecture tickets 05 and 07: the owner decided both, and their comments record how. The **Deferred** on the two design-system skills still stands.
