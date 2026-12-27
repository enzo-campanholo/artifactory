import { existsSync } from "node:fs";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { evidence } from "./evidence.ts";
import {
  checkTimeout,
  createFixtureRepo,
  headCommit,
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

  it("leaves no question manifest, no build ID and no public paths manifest when the build fails", () => {
    for (const file of ["question-manifest.json", "build-id.json", "public-paths.json"]) {
      expect(existsSync(join(repo.root, "dist-worker", file)), file).toBe(false);
    }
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
