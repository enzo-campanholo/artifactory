import { performance } from "node:perf_hooks";
import { parseArgs } from "node:util";
import { closingBlock, formatFailure, type Failure } from "../../src/check-failure.ts";
import { testsVerdictSince } from "./changes-since.ts";
import { beginCheck } from "./provenance.ts";
import { failureLines, type Step } from "./step.ts";
import { artifactChecks } from "./steps/artifact-checks.ts";
import { artifactPages } from "./steps/artifact-pages.ts";
import { artifactTypes } from "./steps/artifact-types.ts";
import { astroCheck } from "./steps/astro-check.ts";
import { build } from "./steps/build.ts";
import { componentReferenceFreshness } from "./steps/component-reference.ts";
import { customBuildRuns } from "./steps/custom-build-runs.ts";
import { eslint } from "./steps/eslint.ts";
import { htmlValidation } from "./steps/html-validate.ts";
import { knip } from "./steps/knip.ts";
import { prettier } from "./steps/prettier.ts";
import { testPlacement } from "./steps/test-placement.ts";
import { restrictedBuildTypes, tsc } from "./steps/tsc.ts";
import { vitest } from "./steps/vitest.ts";
import { inputsOf, passedWith, rememberPass } from "./unchanged-inputs.ts";

const root = process.cwd();
const options = parseArgs({
  options: {
    "last-passed": { type: "string" },
    "artifacts-only": { type: "boolean" },
    "without-vitest": { type: "boolean" },
  },
}).values;
const [scopeOption, otherScopeOption] = (
  ["artifacts-only", "last-passed", "without-vitest"] as const
).filter((name) => options[name] !== undefined);
if (otherScopeOption !== undefined) {
  console.error(
    `pnpm check: --${String(scopeOption)} cannot be combined with --${otherScopeOption}`,
  );
  console.error(
    "Usage: pnpm check [--last-passed <sha>] | pnpm check --artifacts-only | pnpm check --without-vitest",
  );
  process.exit(2);
}

const provenance = beginCheck({
  artifactsOnly: options["artifacts-only"] ?? false,
  lastPassed: options["last-passed"] ?? null,
  withoutVitest: options["without-vitest"] ?? false,
});

if (options["artifacts-only"]) {
  for (const step of [astroCheck, tsc, eslint, prettier, vitest]) {
    provenance.step({
      name: step.name,
      state: "skipped",
      elapsedMs: null,
      failureCount: 0,
      reason: "--artifacts-only",
    });
  }
}

// These read the types Astro generates once it has synced content. Without them every
// `astro:content` import becomes a spurious type error.
const stepsNeedingContentTypes = options["artifacts-only"]
  ? [artifactTypes, restrictedBuildTypes]
  : [astroCheck, artifactTypes, tsc, eslint];
const stepsNeedingBuiltOutput = [artifactPages, htmlValidation, customBuildRuns];

function qualifyScope(): void {
  if (!options["artifacts-only"]) return;
  console.log(
    "pnpm check: artifact scope (--artifacts-only): restricted artifact and catalog build TSC still runs; omitted: Astro template check, root and Worker TSC, ESLint, Prettier, Vitest. Full-scope checking is required before publication.",
  );
}

function report(name: string, failures: Failure[], elapsedMs: number): Failure[] {
  provenance.step({
    name,
    state: failures.length === 0 ? "passed" : "failed",
    elapsedMs,
    failureCount: failures.length,
    reason: null,
  });
  console.log(
    `pnpm check: ${name} ${failures.length === 0 ? "passed" : "failed"} (${(elapsedMs / 1000).toFixed(3)}s)`,
  );
  for (const failure of failures) console.log(formatFailure(failure));
  return failures;
}

async function runStep(step: Step): Promise<Failure[]> {
  const started = performance.now();
  const inputs = inputsOf(root, step);
  if (inputs !== undefined && passedWith(root, step, inputs)) {
    reportUnchanged(step.name);
    return [];
  }
  const result = await step.run(root);
  // A file edited while the step ran may be newer than what the step read.
  if (inputs !== undefined && result.length === 0 && inputsOf(root, step) === inputs) {
    rememberPass(root, step, inputs);
  }
  return report(step.name, result, performance.now() - started);
}

async function runInTurn(steps: Step[]): Promise<Failure[]> {
  const failures: Failure[] = [];
  for (const step of steps) failures.push(...(await runStep(step)));
  return failures;
}

function reportUnchanged(name: string): void {
  const reason = "nothing it reads changed since it last passed";
  provenance.step({ name, state: "passed", elapsedMs: null, failureCount: 0, reason });
  console.log(`pnpm check: ${name} passed (not run again: ${reason})`);
}

function skip(steps: Step[], reason: string): Step[] {
  for (const step of steps)
    provenance.step({
      name: step.name,
      state: "skipped",
      elapsedMs: null,
      failureCount: 0,
      reason,
    });
  console.log(`pnpm check: skipped ${steps.map((step) => step.name).join(", ")}: ${reason}`);
  return [];
}

// A commit that passed already ran these tests, and they can't give a different result unless a
// file they read has changed since.
async function vitestIfTestsAffected(): Promise<Step[]> {
  if (options["without-vitest"]) return skip([vitest], "--without-vitest");
  const lastPassed = options["last-passed"];
  if (lastPassed === undefined) return [vitest];
  const { affected, reason } = await testsVerdictSince(root, lastPassed);
  if (!affected) return skip([vitest], reason);
  console.log(`pnpm check: running Vitest: ${reason}`);
  return [vitest];
}

qualifyScope();

// Phase 1: run light independent checks (which never read `.astro/` or `dist/`) alongside
// `astro build`. Peak memory stays around ~1 GB.
const preBuildSteps = [
  artifactChecks,
  componentReferenceFreshness,
  ...(options["artifacts-only"] ? [] : [prettier]),
  testPlacement,
];
const buildStarted = performance.now();
const [buildOutcome, preBuildFailures] = await Promise.all([
  build(root).then((outcome) => {
    report("astro build", outcome.failures, performance.now() - buildStarted);
    return outcome;
  }),
  runInTurn(preBuildSteps),
]);

const { failures: buildFailures, contentSynced, builtOutput } = buildOutcome;
if (!contentSynced) {
  skip(stepsNeedingContentTypes, "the build failed before Astro synced content");
}
if (!builtOutput) {
  skip(stepsNeedingBuiltOutput, "the build failed");
}

// Phase 2: overlap in-process Volar type checks with subprocess `tsc`/`knip` and built-output
// validation. Heavy steps (`ESLint` and `Vitest`) run alone afterward so peak memory stays
// comfortably inside the 4 GB heavy scope.
const phase2Failures = (
  await Promise.all([
    contentSynced
      ? runInTurn(options["artifacts-only"] ? [artifactTypes] : [artifactTypes, astroCheck])
      : Promise.resolve([]),
    contentSynced
      ? runStep(options["artifacts-only"] ? restrictedBuildTypes : tsc)
      : Promise.resolve([]),
    runStep(knip),
    builtOutput ? runInTurn(stepsNeedingBuiltOutput) : Promise.resolve([]),
  ])
).flat();

// Phase 3: run heavy steps one at a time (`ESLint` peaks ~2 GB; `Vitest` workers run fixture checks).
const heavySteps: Step[] = [
  ...(!options["artifacts-only"] && contentSynced ? [eslint] : []),
  ...(options["artifacts-only"] ? [] : await vitestIfTestsAffected()),
];
const phase3Failures = await runInTurn(heavySteps);

const failures = [...buildFailures, ...preBuildFailures, ...phase2Failures, ...phase3Failures];
const lines = failureLines(failures);

qualifyScope();
process.exitCode = lines.length === 0 ? 0 : 1;
provenance.finish(process.exitCode, lines);
console.log(["", ...closingBlock(lines)].join("\n"));
