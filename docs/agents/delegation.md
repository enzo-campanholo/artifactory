# Delegation and handoffs

## Briefs

A delegated brief names the ticket, the branch or worktree, the files the child owns, the [decision comments](issue-tracker.md#decisions) that bound the work, and the `scripts/heavy` rules from `CLAUDE.md`, with [browser-verification.md](browser-verification.md)'s server rule when the child drives a browser. Carry those pointers and accepted findings into a replacement brief. Recorded authorization covers its stated scope after interruption or compaction; ask only for a still-unresolved decision that blocks the next action.

A review brief also says who receives the review, who decides on each finding, and how accepted findings reach the implementer: in the implementer's next brief, or appended to the ticket. The child reports completion in its final message.

Before accepting any child's result, run `scripts/heavy --status --json` in the child's worktree. Accept it only when `check.applicability` is `current`, or when it is `unknown` from a passing `--last-passed` run on the child's HEAD, with the source unchanged since and compared with a commit CI passed: `check.lastPassedRun.head` equals `git.head`, `check.lastPassedRun.sourceUnchanged` is `true`, and `gh run list --workflow ci.yml --commit <check.lastPassedRun.comparedWith> --status success --limit 1 --json databaseId --jq length` prints `1`. A `--last-passed` run trusts that commit's tests without checking them, so a `comparedWith` that is `null` or that CI didn't pass doesn't count. [Local evidence](#local-evidence) says what each value means. On any other value, any other `unknown` included, resume the child to finish the gate. Resume it even when its final message reports a pass, and leave the gate to the child rather than running it yourself.

## Ownership

Only the session that started a delegated agent can check, message or stop it (in T3 Code, the thread that called it). Keep each returned ID or link exactly as returned. An error saying it belongs to another session means exactly that: the agent is still running, so leave it to that session. Start new work only for what a child left unfinished, never a duplicate of a task still running.

## Capacity

Keep at most two delegated workers active at once on a local machine, nested workers included. The queue runs one heavy job at a time, so a second worker's job waits for the first. Stop a delegated task's session once its result is in, reviewers' included.

## Local evidence

Before resuming local commands, run `scripts/heavy --status --json` from the worktree root. It reports the queue's holder, this checkout's recent jobs and the latest check, without taking the queue. It reports processes, not task completion or approval.

Its `check.applicability` describes the latest local attempt:

- `current`: a successful plain full check of this HEAD, with the source unchanged since.
- `stale`: that pass, but HEAD or the source has changed.
- `unknown`: a scoped, `--without-vitest` or `--last-passed` run, a failure, an interrupted run, or source that changed during the check.
- `none`: no local check evidence.

When that `unknown` is a passing `--last-passed` run on a HEAD, `check.lastPassedRun` gives the HEAD it checked (`head`), the commit it compared with as a full SHA (`comparedWith`, `null` when that didn't resolve) and whether the source is unchanged since it started (`sourceUnchanged`). Otherwise it is `null`.

A missing result never implies success. Keep the source fixed during verification, and never reuse a check result in place of running the gate.

## Handoffs

Append a dated handoff under the ticket's `## Comments` at the end of each task and before a long verification such as `pnpm check`. On a usage or rate limit, write one and stop: if the error gives a reset time and the runtime can wake you then, schedule that; otherwise tell the owner.

```md
### <date>: handoff

Owner: <this session>; delegated agents <exact IDs or links>.
Where: <checkout>, <branch>, HEAD <sha>.
Done: <demonstrated result>; check <scope>, <applicability>.
Partial: <unchecked edits>. Findings: <accepted fixes still due>.
Decisions: <links to approved, unresolved (decision-maker, what it blocks) and deferred comments>.
Running: <command and PID, or none>. Next: <one unblocked action>.
```

A handoff is a snapshot. Before acting on one, confirm branch, push and process facts with Git, `scripts/heavy --status` and `ps`, and read the linked decisions and child histories.
