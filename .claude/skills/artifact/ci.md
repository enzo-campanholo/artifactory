# Check and CI details

## Skipping Vitest

`--last-passed` skips only Vitest, and only when every changed or untracked file is under `artifacts/`, `.scratch/` or `docs/`, or nothing changed. A platform file or an untracked root file runs the tests; an unavailable comparison SHA runs them too. The log gives the reason.

Without `--last-passed`, `pnpm check` runs Vitest unless every file the tests read is as it was when they last passed on this machine. The type checks, ESLint, Prettier and knip are skipped the same way, each by the files it reads, and the log says `passed (not run again: …)`. When a step does run, ESLint, `tsc`, Prettier, `html-validate` and Vitest also reuse passing results for unchanged files and unaffected test files; set `ARTIFACTORY_FULL_VITEST=1` to run every Vitest file regardless of cached passes. The tests of the check itself (`check-caches.test.ts`, `check-evidence.test.ts`) count as affected only when the check or its setup changed, as in CI. A step that failed always runs again.

## Jobs

CI splits the gate so the slow part runs on several machines at once:

- **Plan the tests** compares the push with the last commit that passed, by the rule above, and starts the test jobs only when they're needed.
- **Tests 1/3** to **3/3** each run one shard of the test files, with `scripts/check/test-shard.ts`. Every test file is in exactly one shard; its list of slow files only evens out how long they take. The tests of the check itself, `check-caches.test.ts` and `check-evidence.test.ts`, run only when something they read changed since the last commit that passed: the check's scripts, the configs, the lockfile, the workflow, those tests, or a site file the check or `astro.config.ts` imports. The log says `The tests of the check are skipped: …` or `run: …`, and why.
- **Check** runs everything else, with `pnpm check --without-vitest`. When the tests aren't needed, it also reuses the passes earlier runs saved for the steps whose files haven't changed (`passed (not run again: …)`), and deploys. After a platform change it runs every step.
- **Deploy** runs when the tests were needed, once they and the check have passed. It deploys the build the check made, which GitHub keeps for 7 days; after that, rerun every job, not only the failed ones.

`--without-vitest` is for CI. Locally it proves too little to publish on, so its result counts as `unknown` in [local evidence](../../../docs/agents/delegation.md#local-evidence).

## Deploy steps

What each red step after the check, or in the **Deploy** job, means on `main`:

- **Close public paths** red: nothing was deployed, and an artifact going private may still be open.
- **Open public paths** red: the new version is live, but an artifact going public may still be behind the sign-in.
- **Probe** red: the new version is live, but a path is open or closed that shouldn't be, such as an artifact going public still behind the sign-in or one going private still open.

Rerun once with `gh run rerun <id>` and watch it. If the step is red again, tell the owner what its log says. For Close or Open, give its last lines (`gh run view <id> --log-failed | tail -n 20`): a missing token, a Cookie Path Attribute that's on, or another Access app using the public artifacts' policy is theirs to fix in GitHub's or Cloudflare's settings. For the Probe, give its `OFF` lines (`gh run view <id> --log-failed | grep ' OFF '`): each names a path, what it should answer and what it answered.
