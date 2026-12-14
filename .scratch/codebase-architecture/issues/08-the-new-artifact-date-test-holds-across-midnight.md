# 08: The new-artifact date test holds across midnight

Status: ready-for-agent
Blocked by: the faster-checks work in progress (the concurrent rewrite of `tests/check` and the test suites' structure); start once it has landed, on the test where it now lives.

Source: [the 2026-12-14 survey](../spec.md), stability item S7.

**Problem:** `tests/check/valid-artifacts.test.ts:1864` reads today's date in São Paulo, then runs `pnpm new`, which stamps the published date in São Paulo when it runs. "Scaffolds each artifact with a new ID, today's published date…" (`:2734-2755`) expects the date read first. A run that crosses midnight in São Paulo (03:00 UTC) between the two fails, though `pnpm new` is right.

**What to build:** the test accepts the date in São Paulo at any moment the `pnpm new` runs could have stamped it.

- [ ] The expected date is read before and after the `pnpm new` runs, and the scaffold's published date must equal one of the two.
- [ ] `pnpm check` passes.
