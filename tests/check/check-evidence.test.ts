import { existsSync } from "node:fs";
import { chmod, mkdir, readFile, readdir, rename, rm, stat, writeFile } from "node:fs/promises";
import { join, relative } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prettier } from "../../scripts/check/steps/prettier.ts";
import { evidence, statusOf, type CheckEvidence, type LocalStatus } from "./evidence.ts";
import {
  checkTimeout,
  commitArtifacts,
  createFixtureRepo,
  headCommit,
  succeeds,
  type CheckRun,
  type FixtureRepo,
} from "./fixture-repo.ts";

// A check writes its report as it starts, and under the other Vitest worker's checks that can
// take far longer than a fixed wait allows, so this waits for as long as the test may run.
async function reportOnceStarted(checks: string, isNew: (name: string) => boolean) {
  for (;;) {
    const report = (await readdir(checks)).find((name) => isNew(name) && name.endsWith(".json"));
    if (report !== undefined) return report;
    await sleep(50);
  }
}

// Any will do, so these tests don't depend on what the design system calls its files.
async function someStylesheet(repo: FixtureRepo): Promise<string> {
  const folder = join(repo.root, "design-system/src");
  const name = (await readdir(folder)).sort().find((file) => file.endsWith(".css"));
  if (name === undefined) throw new Error(`no stylesheet in ${folder}`);
  return join(folder, name);
}

describe("check evidence for a working tree", () => {
  let repo: FixtureRepo;
  let full: CheckRun;
  let baseline: CheckEvidence;
  let admin: string;

  beforeAll(async () => {
    repo = await createFixtureRepo({
      ".scratch/input.txt": "first\n",
      "artifacts/motion/index.mdx": [
        "---",
        "id: m0t1on01",
        "title: Motion",
        "subject: Physics",
        "lang: en",
        "published: 2026-10-15",
        "---",
        "",
        "Speed is distance divided by time.",
        "",
      ].join("\n"),
    });
    await commitArtifacts(repo);
    admin = (await repo.run("git", ["rev-parse", "--absolute-git-dir"])).stdout.trim();
    full = await repo.check();
    baseline = (await evidence(repo)).report;
  }, checkTimeout);

  afterAll(() => repo.remove());

  it("attaches full success to actual tracked and nonignored working content without staging it", async () => {
    expect(full.exitCode).toBe(0);
    expect(full.summary).toEqual(["pnpm check: 0 failures"]);
    expect(baseline).toMatchObject({
      schemaVersion: 1,
      scope: "full",
      exitCode: 0,
      failureCount: 0,
      options: { artifactsOnly: false, lastPassed: null },
    });
    expect(baseline.source.start).toMatch(/^[a-f0-9]{64}$/);
    expect(baseline.source.end).toBe(baseline.source.start);
    expect(baseline.source.drifted).toBe(false);
    expect(baseline.source.limit).toContain("do not edit during verification");
    const passed = await statusOf(repo);
    expect(passed.check.applicability).toBe("current");
    expect(passed.check.lastPassedRun).toBeNull();
    expect((await repo.run("git", ["diff", "--cached", "--name-only"])).stdout).toBe("");

    const input = join(repo.root, ".scratch/input.txt");
    const tracked = join(repo.root, "README.md");
    const original = await readFile(tracked, "utf8");
    for (const content of ["second\n", "third\n"]) {
      await writeFile(input, content);
      expect((await statusOf(repo)).check.applicability).toBe("stale");
    }
    await rm(input);
    expect((await statusOf(repo)).check.applicability).toBe("stale");
    await writeFile(input, "first\n");
    for (const content of [original + "\nFirst edit.\n", original + "\nSecond edit.\n"]) {
      await writeFile(tracked, content);
      const dirty = await statusOf(repo);
      expect(dirty.git.dirtyPaths).toContain("README.md");
      expect(dirty.check.applicability).toBe("stale");
    }
    await writeFile(tracked, original);
    const { mode } = await stat(tracked);
    try {
      await chmod(tracked, mode ^ 0o100);
      expect((await statusOf(repo)).check.applicability).toBe("stale");
    } finally {
      await chmod(tracked, mode);
    }
    await rename(tracked, join(repo.root, "README-renamed.md"));
    expect((await statusOf(repo)).check.applicability).toBe("stale");
    await rename(join(repo.root, "README-renamed.md"), tracked);
    for (const generated of [".look", ".astro", ".build", "dist", "sources"]) {
      await mkdir(join(repo.root, generated), { recursive: true });
      await writeFile(join(repo.root, generated, "private.txt"), "ignored content");
    }
    expect((await statusOf(repo)).check.applicability).toBe("current");
  });

  it(
    "reports the HEAD a passing last-passed run checked, the commit it compared with and whether the source is unchanged since, and keeps it unknown",
    async () => {
      const checked = await headCommit(repo);
      const run = await repo.check(["--last-passed", "HEAD"]);
      expect(run.exitCode).toBe(0);
      expect(run.output).toContain("pnpm check: skipped Vitest:");
      const passed = await statusOf(repo);
      expect(passed.check.applicability).toBe("unknown");
      const unchanged = { head: checked, comparedWith: checked, sourceUnchanged: true };
      expect(passed.check.lastPassedRun).toEqual(unchanged);

      const tracked = join(repo.root, "README.md");
      const original = await readFile(tracked, "utf8");
      await writeFile(tracked, original + "\nAn edit.\n");
      expect((await statusOf(repo)).check.lastPassedRun).toEqual({
        ...unchanged,
        sourceUnchanged: false,
      });
      await writeFile(tracked, original);
      expect((await statusOf(repo)).check.lastPassedRun).toEqual(unchanged);

      await succeeds(
        repo.run("git", [
          "-c",
          "user.name=Fixture",
          "-c",
          "user.email=fixture@localhost",
          "commit",
          "--quiet",
          "--allow-empty",
          "--message",
          "Move HEAD past the checked commit",
        ]),
      );
      try {
        const moved = await statusOf(repo);
        expect(moved.git.head).not.toBe(checked);
        expect(moved.check.applicability).toBe("unknown");
        expect(moved.check.lastPassedRun).toEqual(unchanged);
      } finally {
        await succeeds(repo.run("git", ["reset", "--quiet", "--soft", checked]));
      }
    },
    checkTimeout,
  );

  it(
    "skips Vitest for an artifact-only change since the last passing commit, runs again no step whose files are unchanged, and records drift during the check",
    async () => {
      const lastPassed = await headCommit(repo);
      const checks = join(admin, "artifactory-heavy/checks");
      const previous = new Set(await readdir(checks));
      const entry = join(repo.root, "artifacts/motion/index.mdx");
      const original = await readFile(entry, "utf8");
      await writeFile(entry, original + "\nVelocity also has a direction.\n");
      const run = repo.check(["--last-passed", lastPassed]);
      await reportOnceStarted(checks, (name) => !previous.has(name));
      await writeFile(join(repo.root, ".scratch/input.txt"), "changed during verification\n");
      const scoped = await run;
      expect(scoped.exitCode).toBe(0);
      expect(scoped.output).toContain(
        `pnpm check: skipped Vitest: every file changed since ${lastPassed} is under artifacts/, .scratch/ or docs/, which no test reads`,
      );
      expect(scoped.output).not.toContain("pnpm check: Vitest passed");
      // The full check passed them on the same code.
      for (const step of ["astro check", "tsc", "ESLint"]) {
        expect(scoped.output).toContain(
          `pnpm check: ${step} passed (not run again: nothing it reads changed since it last passed)`,
        );
      }
      const observed = await evidence(repo);
      expect(observed.report).toMatchObject({
        scope: "last-passed",
        options: { artifactsOnly: false, lastPassed },
        exitCode: 0,
        failureCount: 0,
      });
      expect(observed.report.source.start).not.toBe(observed.report.source.end);
      expect(observed.report.source.drifted).toBe(true);
      expect(observed.status.check.applicability).not.toBe("current");
      expect(observed.status.check.lastPassedRun).toEqual({
        head: lastPassed,
        comparedWith: lastPassed,
        sourceUnchanged: false,
      });
      await writeFile(join(repo.root, ".scratch/input.txt"), "first\n");
      await writeFile(entry, original);
      const restored = await statusOf(repo);
      expect(restored.check.applicability).not.toBe("current");
      expect(restored.check.lastPassedRun).toEqual(observed.status.check.lastPassedRun);
    },
    checkTimeout,
  );

  it(
    "keeps success without Vitest unknown, naming the skipped tests, and lints and type-checks nothing again for a stylesheet",
    async () => {
      const stylesheet = await someStylesheet(repo);
      const original = await readFile(stylesheet, "utf8");
      await writeFile(stylesheet, `${original}\nbody {\n  margin: 0;\n}\n`);
      const run = await repo
        .check(["--without-vitest"])
        .finally(() => writeFile(stylesheet, original));
      expect(run.summary).toEqual(["pnpm check: 0 failures"]);
      expect(run.output).toContain("pnpm check: skipped Vitest: --without-vitest");
      for (const step of ["astro check", "tsc", "ESLint"]) {
        expect(run.output).toContain(
          `pnpm check: ${step} passed (not run again: nothing it reads changed since it last passed)`,
        );
      }
      expect(run.output).toMatch(/^pnpm check: Prettier passed \(\d+\.\d+s\)$/m);
      const observed = await evidence(repo);
      expect(observed.report).toMatchObject({ scope: "without-vitest", exitCode: 0 });
      expect(observed.status.check.applicability).toBe("unknown");
      expect(observed.status.check.lastPassedRun).toBeNull();
    },
    checkTimeout,
  );

  it(
    "reports an unformatted file again for as long as it stays unformatted, whatever Prettier's cache holds",
    async () => {
      const stylesheet = await someStylesheet(repo);
      const original = await readFile(stylesheet, "utf8");
      try {
        expect(await prettier.run(repo.root)).toEqual([]);
        await writeFile(stylesheet, `${original}\nbody{margin:0}\n`);
        const first = await prettier.run(repo.root);
        expect(first).toHaveLength(1);
        expect(JSON.stringify(first)).toContain(relative(repo.root, stylesheet));
        expect(await prettier.run(repo.root)).toEqual(first);
      } finally {
        await writeFile(stylesheet, original);
      }
    },
    checkTimeout,
  );

  it.each(["checks", "jobs"])(
    "keeps the combined gate footer final when %s evidence fails",
    async (directory) => {
      const checks = join(admin, "artifactory-heavy/checks");
      const target = join(admin, "artifactory-heavy", directory);
      const backup = `${target}-saved`;
      const previous = new Set(await readdir(checks));
      const run = repo.run("bash", [
        "-c",
        directory === "checks" ? "pnpm check --artifacts-only 2>&1" : "pnpm check 2>&1",
      ]);
      let replaced = false;
      try {
        const runningReport = await reportOnceStarted(checks, (name) => !previous.has(name));
        const initial = JSON.parse(
          await readFile(join(checks, runningReport), "utf8"),
        ) as CheckEvidence;
        expect(initial.exitCode).toBeNull();
        await rename(target, backup);
        replaced = true;
        await writeFile(target, "not a directory");
        const withoutSidecar = await run;
        expect(withoutSidecar.exitCode).toBe(0);
        if (directory === "checks") {
          expect(withoutSidecar.output).toContain("pnpm check: provenance unavailable:");
        } else {
          const report = JSON.parse(
            await readFile(join(checks, runningReport), "utf8"),
          ) as CheckEvidence;
          expect(report).toMatchObject({ scope: "full", exitCode: 0, failureCount: 0 });
          expect(report.steps.every((step) => step.state === "passed")).toBe(true);
          expect(withoutSidecar.output).not.toContain("pnpm check: provenance unavailable:");
        }
        expect(withoutSidecar.output.trimEnd().endsWith("\npnpm check: 0 failures")).toBe(true);
        expect((await statusOf(repo)).check.applicability).toBe("unknown");
      } finally {
        await run;
        if (replaced) {
          await rm(target);
          await rename(backup, target);
        }
      }
      expect((await statusOf(repo)).check.applicability).toBe("unknown");
    },
    checkTimeout,
  );

  it(
    "keeps terminal metadata diagnostics and the payload exit code for ordinary heavy jobs",
    async () => {
      const jobs = join(admin, "artifactory-heavy/jobs");
      const backup = `${jobs}-saved`;
      const run = repo.run("node", [
        "scripts/heavy-command.ts",
        "bash",
        "-c",
        'mv "$1" "$2" && printf blocked > "$1" && exit 7',
        "fixture",
        jobs,
        backup,
      ]);
      try {
        const failedMetadata = await run;
        expect(failedMetadata.exitCode).toBe(7);
        expect(failedMetadata.output).toContain("scripts/heavy: job evidence unavailable:");
        expect((await statusOf(repo)).check.applicability).toBe("unknown");
      } finally {
        await run;
        if (existsSync(backup)) {
          await rm(jobs);
          await rename(backup, jobs);
        }
      }
    },
    checkTimeout,
  );

  it(
    "keeps the latest incomplete, corrupt or missing attempt unknown instead of exposing an older success",
    async () => {
      const run = repo.run("node", [
        "scripts/heavy-command.ts",
        "node",
        "scripts/check/main.ts",
        "--artifacts-only",
      ]);
      let running: LocalStatus | undefined;
      for (let attempt = 0; attempt < 200; attempt++) {
        const observed = await statusOf(repo);
        const newest = observed.jobs[0];
        if (
          newest?.state === "running" &&
          newest.checkReportPath !== null &&
          existsSync(newest.checkReportPath)
        ) {
          const report = JSON.parse(
            await readFile(newest.checkReportPath, "utf8"),
          ) as CheckEvidence;
          if (report.exitCode === null) {
            running = observed;
            break;
          }
        }
        await sleep(25);
      }
      expect(running).toBeDefined();
      expect(running?.check.applicability).toBe("unknown");
      const latest = running?.check.reportPath ?? "";
      const pids = await repo.run("pgrep", [
        "-f",
        "(^|/)node scripts/check/main.ts --artifacts-only$",
      ]);
      for (const pid of pids.stdout
        .trim()
        .split("\n")
        .map(Number)
        .filter((pid) => pid > 0)) {
        const cwd = await repo.run("readlink", [`/proc/${String(pid)}/cwd`]);
        if (cwd.stdout.trim() === repo.root) process.kill(pid, "SIGTERM");
      }
      const interrupted = await run;
      expect(interrupted.exitCode).toBe(143);
      const incomplete = JSON.parse(await readFile(latest, "utf8")) as CheckEvidence;
      expect(incomplete.exitCode).toBeNull();
      expect((await statusOf(repo)).check.applicability).toBe("unknown");
      await writeFile(latest, "corrupt");
      expect((await statusOf(repo)).check.applicability).toBe("unknown");
      await rm(latest);
      expect((await statusOf(repo)).check.applicability).toBe("unknown");
      await succeeds(repo.run("git", ["diff", "--exit-code", "--cached"]));
    },
    checkTimeout,
  );
});
