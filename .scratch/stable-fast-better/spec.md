# Stable, fast and better: the 2026-12-14 orchestration

Status: claimed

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
