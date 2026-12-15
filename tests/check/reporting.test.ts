import { existsSync } from "node:fs";
import {
  chmod,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rename,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  checkTimeout,
  commitArtifacts,
  createFixtureRepo,
  headCommit,
  succeeds,
  type CheckRun,
  type CommandRun,
  type FixtureRepo,
} from "./fixture-repo.ts";

describe("a repo with an artifact whose math fails, unformatted platform code, a misplaced test and a stale component reference", () => {
  let repo: FixtureRepo;
  let run: CheckRun;
  let lastPassed: string;

  const expectedFailures = [
    "artifacts/quimica/index.mdx:9:12 error math: Temml can't render this math: Expected '}', got 'EOF' (artifact skill: Math)",
    "astro.config.ts:1:1 error prettier: is not formatted; run `pnpm format` (artifact skill: Platform changes)",
    "design-system/COMPONENTS.md:1:1 error component-reference: is out of date with the design system's source; run `pnpm components` (artifact skill: Platform changes)",
    "src/pages/404.astro:2:7 error TS2322: Type 'string' is not assignable to type 'number'. (artifact skill: Platform changes)",
    "src/stray.spec.ts:1:1 error knip/files: `src/stray.spec.ts` is unused (artifact skill: Platform changes)",
    "src/stray.spec.ts:1:1 error test-placement: Vitest runs only *.test.ts files in a seam folder: tests/check, tests/worker, tests/store, tests/scoring, tests/stepping (artifact skill: Platform changes)",
  ];

  beforeAll(async () => {
    repo = await createFixtureRepo({
      "artifacts/quimica/index.mdx": [
        "---",
        "id: qu1m1ca1",
        "title: Química",
        "subject: Física",
        "lang: pt-BR",
        "published: 2026-10-15",
        "---",
        "",
        "Texto $x^{2$.",
        "",
      ].join("\n"),
      "astro.config.ts": [
        'import mdx from "@astrojs/mdx";',
        'import { defineConfig } from "astro/config";',
        'import { builtOutput } from "./src/built-output.ts";',
        'import { richContent } from "./src/rich-content.ts";',
        'export default defineConfig({ output: "static", prerenderConflictBehavior: "error", integrations: [builtOutput(), richContent(), mdx(), { name: "fixture-types", hooks: { "astro:config:done": ({ injectTypes }) => { injectTypes({ filename: "fixture.d.ts", content: "declare namespace App { interface Locals { fixtureTitle: number; } }" }); } } }] });',
        "",
      ].join("\n"),
      "src/pages/404.astro": [
        "---",
        'const title: typeof Astro.locals.fixtureTitle = "Not found";',
        "---",
        "",
        "<!doctype html>",
        '<html lang="en">',
        "  <head>",
        '    <meta charset="utf-8" />',
        "    <title>Not found</title>",
        "  </head>",
        "  <body>",
        "    <h1>{title}</h1>",
        "  </body>",
        "</html>",
        "",
      ].join("\n"),
      "design-system/COMPONENTS.md":
        "# Components\n\nA reference generated before the components changed.\n",
      "src/stray.spec.ts":
        'import { expect, it } from "vitest";\n\nit("runs", () => {\n  expect(1).toBe(1);\n});\n',
    });
    lastPassed = await headCommit(repo);
    run = await repo.check(["--last-passed", lastPassed]);
  }, checkTimeout);

  afterAll(() => repo.remove());

  it("records full selection, actual failed/skipped steps and nonzero completion without current green evidence", async () => {
    const { status, report } = await evidence(repo);
    expect(status.check.applicability).toBe("unknown");
    expect(status.check.lastPassedRun).toBeNull();
    expect(report).toMatchObject({
      schemaVersion: 1,
      checkout: repo.root,
      head: lastPassed,
      options: { artifactsOnly: false, lastPassed },
      scope: "last-passed",
      exitCode: 1,
      failureCount: 6,
    });
    expect(report.failures).toEqual(expectedFailures);
    expect(report.steps).toContainEqual({
      name: "artifact pages",
      state: "skipped",
      elapsedMs: null,
      failureCount: 0,
      reason: "the build failed",
    });
    expect(report.steps.some((step) => step.name === "Vitest" && step.state === "passed")).toBe(
      true,
    );
    expect(report.source.start).toBe(report.source.end);
    expect(report.source.drifted).toBe(false);
  });

  it("reports every failure in one run and exits non-zero", () => {
    expect(run.exitCode).toBe(1);
    expect(run.summary.slice(1)).toEqual(expectedFailures);
  });

  it("closes with a block that counts the failures and repeats every line", () => {
    expect(run.summary[0]).toBe("pnpm check: 6 failures");
    const beforeSummary = run.output.slice(0, run.output.lastIndexOf("pnpm check: 6 failures"));
    for (const failure of expectedFailures) expect(beforeSummary).toContain(failure);
    for (const step of ["astro build", "astro check"]) {
      expect(beforeSummary).toMatch(
        new RegExp(`^pnpm check: ${step} (passed|failed) \\(\\d+\\.\\d{3}s\\)$`, "m"),
      );
    }
    // Fixture repos share their passes, so an earlier run may have left this one nothing to run.
    expect(beforeSummary).toMatch(
      /^pnpm check: Vitest passed \((\d+\.\d{3}s|not run again: .+)\)$/m,
    );
  });

  it("skips only the checks that need the built output when the build fails", () => {
    expect(run.output).toContain(
      "pnpm check: skipped artifact pages, html-validate, custom build runs: the build failed",
    );
    expect(run.output).not.toMatch(
      /pnpm check: (artifact pages|html-validate|custom build runs) (passed|failed)/,
    );
    expect(run.output).toContain("pnpm check: astro check failed");
    expect(run.output).toContain("pnpm check: tsc passed");
    expect(run.output).toContain("pnpm check: ESLint passed");
  });

  it("checks Astro pages against integration-provided types after the build fails", () => {
    expect(run.summary).toContain(
      "src/pages/404.astro:2:7 error TS2322: Type 'string' is not assignable to type 'number'. (artifact skill: Platform changes)",
    );
  });

  it("runs Vitest when a platform file changed since the last commit that passed", () => {
    expect(run.output).toMatch(
      new RegExp(`^pnpm check: running Vitest: \\S+ changed since ${lastPassed}$`, "m"),
    );
    expect(run.output).toContain("pnpm check: Vitest passed");
    expect(run.output).not.toContain("skipped Vitest");
  });
});

describe("an artifact whose MDX won't compile", () => {
  let repo: FixtureRepo;
  let run: CheckRun;

  beforeAll(async () => {
    repo = await createFixtureRepo({
      "artifacts/unclosed-tag/index.mdx": [
        "---",
        "id: unc10sed",
        "title: Unclosed tag",
        "subject: Biology",
        "lang: pt-BR",
        "published: 2026-10-15",
        "---",
        "",
        "Texto.",
        "<div>",
        "",
      ].join("\n"),
      "artifacts/unclosed-tag/passos.build.ts": [
        'import { defineBuild } from "@artifactory/design-system/stage-build";',
        "",
        "export default defineBuild({ steps: () => [{ say: 'Começa.' }] });",
        "",
      ].join("\n"),
    });
    run = await repo.check(["--artifacts-only"]);
  }, checkTimeout);

  afterAll(() => repo.remove());

  it("reports the syntax error at its line in the artifact's source, and nothing about the build beside it", () => {
    expect(run.exitCode).toBe(1);
    expect(run.summary).toEqual([
      "pnpm check: 1 failure",
      "artifacts/unclosed-tag/index.mdx:10:1 error build: 10:1: Expected a closing tag for `<div>` (10:1) (mdx-jsx:unexpected-character) (artifact skill: Build failures)",
    ]);
  });
});

function motionArtifact(body: string, fields = ["subject: Physics"]): string {
  return [
    "---",
    "id: m0t1on01",
    "title: Motion",
    ...fields,
    "lang: en",
    "published: 2026-10-15",
    "---",
    "",
    body,
    "",
  ].join("\n");
}

interface BuildAround {
  build: CommandRun;
  buildIdWritten: boolean;
  other: CommandRun;
}

describe("a build while another Astro command runs in its checkout", () => {
  let repo: FixtureRepo;
  let signals: string;
  let passing: BuildAround;
  let failing: BuildAround;

  const entry = "artifacts/motion/index.mdx";
  const astro = () => join(repo.root, "node_modules/.bin/astro");

  // The fixture's build waits once it has generated every page and reported every failure, before
  // it decides whether it failed, and goes on once the other command has ended.
  async function buildAround(other: () => Promise<CommandRun>): Promise<BuildAround> {
    await rm(join(signals, "paused"), { force: true });
    await rm(join(signals, "resume"), { force: true });
    const build = repo.run(astro(), ["build"]);
    const paused = (async () => {
      while (!existsSync(join(signals, "paused"))) await sleep(50);
    })();
    if (await Promise.race([build.then(() => true), paused.then(() => false)])) {
      throw new Error(`the build ended before it paused:\n${(await build).output}`);
    }
    const otherRun = await other().finally(() => writeFile(join(signals, "resume"), ""));
    return {
      build: await build,
      buildIdWritten: existsSync(join(repo.root, "dist-worker/build-id.json")),
      other: otherRun,
    };
  }

  beforeAll(async () => {
    signals = await mkdtemp(join(tmpdir(), "artifactory-build-pause-"));
    repo = await createFixtureRepo({
      [entry]: motionArtifact("Speed is distance divided by time."),
      "astro.config.ts": [
        'import { existsSync, writeFileSync } from "node:fs";',
        'import { setTimeout as sleep } from "node:timers/promises";',
        'import mdx from "@astrojs/mdx";',
        'import type { AstroIntegration } from "astro";',
        'import { defineConfig } from "astro/config";',
        'import { builtOutput } from "./src/built-output.ts";',
        'import { richContent } from "./src/rich-content.ts";',
        "const pause: AstroIntegration = {",
        '  name: "fixture-pause",',
        "  hooks: {",
        '    "astro:build:done": async () => {',
        `      writeFileSync(${JSON.stringify(join(signals, "paused"))}, "");`,
        `      while (!existsSync(${JSON.stringify(join(signals, "resume"))})) await sleep(50);`,
        "    },",
        "  },",
        "};",
        'export default defineConfig({ output: "static", prerenderConflictBehavior: "error", integrations: [pause, builtOutput(), richContent(), mdx()] });',
        "",
      ].join("\n"),
    });
    passing = await buildAround(async () => {
      await mkdir(join(repo.root, "artifacts/broken"));
      await writeFile(join(repo.root, "artifacts/broken/index.mdx"), motionArtifact("Text.", []));
      const sync = await repo.run(astro(), ["sync"]);
      await rm(join(repo.root, "artifacts/broken"), { recursive: true });
      return sync;
    });
    await writeFile(join(repo.root, entry), motionArtifact("Speed is $v = d/{t$."));
    failing = await buildAround(() => repo.run(astro(), ["sync"]));
  }, checkTimeout);

  afterAll(async () => {
    await repo.remove();
    await rm(signals, { recursive: true, force: true });
  });

  it("keeps another command's failures out of the build", () => {
    expect(passing.other.exitCode).not.toBe(0);
    expect(passing.other.output).toContain(
      "artifacts/broken/index.mdx:1:1 error frontmatter: `subject` is missing (artifact skill: Frontmatter)",
    );
    expect(passing.build.exitCode).toBe(0);
    expect(passing.buildIdWritten).toBe(true);
  });

  it("keeps the build's failures when another command runs after them", () => {
    expect(failing.other.exitCode).toBe(0);
    expect(failing.build.output).toContain(
      "artifacts/motion/index.mdx:9:19 error math: Temml can't render this math: Expected '}', got 'EOF' (artifact skill: Math)",
    );
    expect(failing.build.exitCode).not.toBe(0);
    expect(failing.buildIdWritten).toBe(false);
  });
});

interface CheckEvidence {
  schemaVersion: number;
  scope: string;
  exitCode: number | null;
  source: { start: string | null; end: string | null; drifted: boolean | null; limit: string };
  failures: string[];
  steps: { name: string; state: string; reason: string | null }[];
}

interface LocalStatus {
  git: { head: string | null; dirtyPaths: string[] };
  jobs: { id: string; state: string; exitCode: number | null; checkReportPath: string | null }[];
  check: {
    reportPath: string | null;
    applicability: string;
    lastPassedRun: {
      head: string;
      comparedWith: string | null;
      sourceUnchanged: boolean;
    } | null;
  };
}

async function statusOf(repo: FixtureRepo): Promise<LocalStatus> {
  const result = await repo.run("node", ["scripts/heavy-command.ts", "--status", "--json"]);
  expect(result.exitCode).toBe(0);
  return JSON.parse(result.stdout) as LocalStatus;
}

// A check writes its report as it starts, and under the other Vitest worker's checks that can
// take far longer than a fixed wait allows, so this waits for as long as the test may run.
async function reportOnceStarted(checks: string, isNew: (name: string) => boolean) {
  for (;;) {
    const report = (await readdir(checks)).find((name) => isNew(name) && name.endsWith(".json"));
    if (report !== undefined) return report;
    await sleep(50);
  }
}

async function evidence(repo: FixtureRepo) {
  const status = await statusOf(repo);
  expect(status.check.reportPath).not.toBeNull();
  const report = JSON.parse(await readFile(status.check.reportPath ?? "", "utf8")) as CheckEvidence;
  return { status, report };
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
    "skips Vitest for an artifact-only change since the last passing commit and records drift during the check",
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
    "keeps artifact-only success qualified",
    async () => {
      const scoped = await repo.check(["--artifacts-only"]);
      expect(scoped.exitCode).toBe(0);
      expect(scoped.output).toContain("Full-scope checking is required before publication.");
      const observed = await evidence(repo);
      expect(observed.report).toMatchObject({
        scope: "artifacts-only",
        options: { artifactsOnly: true, lastPassed: null },
        exitCode: 0,
        failureCount: 0,
      });
      expect(observed.report.source.drifted).toBe(false);
      expect(observed.status.check.applicability).toBe("unknown");
      expect(observed.status.check.lastPassedRun).toBeNull();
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

  it(
    "runs a step again only once a file it reads has changed since it passed, and never takes a failure for a pass",
    async () => {
      const stylesheet = join(repo.root, "design-system/src/page.css");
      await writeFile(stylesheet, `${await readFile(stylesheet, "utf8")}\nbody{margin:0}\n`);
      for (const run of [await repo.check(), await repo.check()]) {
        expect(run.summary).toEqual([
          "pnpm check: 1 failure",
          "design-system/src/page.css:1:1 error prettier: is not formatted; run `pnpm format` (artifact skill: Platform changes)",
        ]);
        for (const typeCheck of ["astro check", "tsc", "ESLint"]) {
          expect(run.output).toContain(
            `pnpm check: ${typeCheck} passed (not run again: nothing it reads changed since it last passed)`,
          );
        }
        expect(run.output).toMatch(/^pnpm check: Prettier failed \(\d+\.\d+s\)$/m);
      }
    },
    checkTimeout,
  );
});
