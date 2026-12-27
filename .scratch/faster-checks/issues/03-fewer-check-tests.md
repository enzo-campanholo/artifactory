# 03: Fewer runs of the check in its own tests

Status: claimed
Blocked by: 02

**Problem:** `check-evidence.test.ts` and `check-caches.test.ts` are the two longest test files, and the longest file sets how long a platform run takes. Each runs the whole check many times over a fixture repo. Some of those runs prove what another test already proves, some prove one thing where they could prove two, and all of them run after a change to a page's CSS, which can't change how the check remembers its passes.

**What to build:** the same guarantees from fewer runs, and those two files only when what they test has changed.

- [x] Every assertion removed is still made somewhere, listed below.
- [x] CI runs the tests of the check only when the check or its setup changed since the last commit that passed, and its log says which and why.
- [x] A change to the check still gets those tests when the push after it fixes something else.
- [x] Measured on CI, before and after.

## Comments

### 2026-12-24: approved

**Approved:** the owner asked on 2026-12-24 for redundant and low-signal tests to go ("I don't want anything breaking and I don't want to remove valuable tests"), was shown this list, and said yes to it and to running the tests of the check only when the check changes. Merging is the owner's.

### 2026-12-24: what went, and what covers it

| Test | What happened | Covered by |
| --- | --- | --- |
| `artifact-failures`: a repo whose only failure is an artifact's math | removed | the same line in `reporting.test.ts`, which now also asserts that no question manifest, build ID or public paths manifest is left |
| `check-evidence`: runs a step again only once a file it reads has changed | removed, two full checks | "not run again" for `astro check`, `tsc` and ESLint is now asserted in the `--last-passed` test's run and, after a stylesheet change, in the `--without-vitest` one; a changed file running its step again is `check-caches`; a failure never taken for a pass is `artifact-checks` |
| `check-evidence`: keeps artifact-only success qualified | moved | `empty-library.test.ts`, which already runs a passing `--artifacts-only` check |

Left alone: the store's setup file and the global script in one run of `check-caches`, where the script would change Vitest's key as a whole and hide a setup file it had stopped reading; breaking the `checks` and the `jobs` evidence folders in one run, which would lose the proof that a check's evidence survives a broken jobs folder; and the nested tsconfig test, whose failure could hide the global script's.

**The tests of the check** are left out of a CI run only when every file changed since the last commit that passed on the branch is the site's or another test's. Anything not on that list runs them, a new kind of file included, and so does a site file the check or its build imports. That last commit either ran them or left them out by the same rule, so a change to the check is always tested before a run can pass. Of the last 150 commits on `main`, 79 changed platform files, and 42 of those would have left them out (first given as 38; counted again on 2026-12-26, before and after the second review's fixes).

### 2026-12-24: review

An independent review of the first version found no way for a change under `scripts/` to go untested, and these gaps, all closed: `worker/tsconfig.json` and `design-system/package.json` were not on the list, though a local run counts them; nor was what `astro.config.ts` imports, nor the `README.md` one of the tests edits; nothing asserted any more that a stylesheet change leaves the type checks alone; and the shared run in `check-caches` could hide a fault, so its two tests have their own runs again.

### 2026-12-24: measured

Whole CI runs, on the same runners as ticket 02, which vary by up to half.

| Push | Before | After |
| --- | --- | --- |
| The check or its setup changed | 186 s to 204 s | 160 s and 212 s; 152 s and 173 s before the review's fixes |
| Only the site or other tests changed | the same | 112 s, one run |

604 tests passed before and 603 after, as two went, one was added and one moved. With a broken check on a branch, a push that changed only the site still ran the tests of the check and stayed red.

### 2026-12-26: second review

A second independent review, of the fixes above, found no way for a change under `scripts/`, in a root config, in the lockfile or in the workflow to go untested. Its two gaps in this ticket are closed: `src/content.config.ts` with what it imports, which Astro loads by name, and `tests/store/page-per-test.ts`, which every fixture repo gets a copy of, now count as the check's; and nothing proved any more that Prettier fails twice on the same unformatted file, which its own cache could hide, so `check-evidence` runs that step on its own to show it. The stylesheet those tests edit is now whichever the design system has, so renaming one can't break them.
