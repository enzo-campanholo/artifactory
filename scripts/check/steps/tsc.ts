import type { Failure } from "../../../src/check-failure.ts";
import { runTool } from "../run-tool.ts";
import { matchLines } from "../match-lines.ts";
import { unexplainedExit, type Step } from "../step.ts";
import { inputsFor, isCode, passedWithKey, rememberPassForKey } from "../unchanged-inputs.ts";

const diagnostic =
  /^(?<file>\S.*)\((?<line>\d+),(?<column>\d+)\): error (?<code>TS\d+): (?<message>.*)$/;

type Reads = NonNullable<Step["reads"]>;

interface ProjectConfig {
  readonly key: string;
  readonly project: string;
  readonly buildInfo: string;
  readonly skillSection: Failure["skillSection"];
  readonly reads: Reads;
}

const isCatalogBuild = (file: string) => /^design-system\/catalog\/[^/]+\.build\.ts$/.test(file);

const restrictedBuildReads: Reads = (file) =>
  file === "tsconfig.builds.json" ||
  file === "package.json" ||
  file === "design-system/package.json" ||
  file.endsWith(".d.ts") ||
  (file.startsWith("artifacts/") && file.endsWith(".ts")) ||
  ((file.startsWith("design-system/") || file.startsWith("src/")) && isCode(file));

const workerReads: Reads = (file) =>
  file === "worker/tsconfig.json" ||
  file === "package.json" ||
  file === "design-system/package.json" ||
  file.endsWith(".d.ts") ||
  ((file.startsWith("worker/") ||
    file.startsWith("tests/worker/") ||
    file.startsWith("design-system/") ||
    file.startsWith("src/")) &&
    isCode(file));

const platformReads: Reads = (file) =>
  isCode(file) &&
  !file.startsWith("worker/") &&
  !file.startsWith("tests/worker/") &&
  !(file.startsWith("artifacts/") && file.endsWith(".ts")) &&
  !isCatalogBuild(file);

const restrictedBuildProject: ProjectConfig = {
  key: "tsc-builds",
  project: "tsconfig.builds.json",
  buildInfo: "node_modules/.cache/tsc/builds.tsbuildinfo",
  skillSection: "Custom builds",
  reads: restrictedBuildReads,
};

// The Worker runs on Workers runtime types, which clash with the DOM and Node types the rest of the
// repo uses, so it is its own TypeScript program. Custom builds are another, with no DOM or Node
// types, so a build that reaches past the Stage fails at the global it names.
const projects: readonly ProjectConfig[] = [
  {
    key: "tsc-platform",
    project: "tsconfig.json",
    buildInfo: "node_modules/.cache/tsc/platform.tsbuildinfo",
    skillSection: "Platform changes",
    reads: platformReads,
  },
  {
    key: "tsc-worker",
    project: "worker/tsconfig.json",
    buildInfo: "node_modules/.cache/tsc/worker.tsbuildinfo",
    skillSection: "Platform changes",
    reads: workerReads,
  },
  restrictedBuildProject,
];

export const tsc: Step = {
  name: "tsc",
  reads: isCode,
  run: (root) => checkProjects(root, projects),
};

export const restrictedBuildTypes: Step = {
  name: "restricted build tsc",
  reads: restrictedBuildReads,
  run: (root) => checkProjects(root, [restrictedBuildProject]),
};

async function checkProject(root: string, config: ProjectConfig): Promise<Failure[]> {
  const { key, project, buildInfo, skillSection, reads } = config;
  const inputs = inputsFor(root, reads);
  if (passedWithKey(root, key, inputs)) return [];
  const tscRun = await runTool(root, "tsc", [
    "--noEmit",
    "--pretty",
    "false",
    "--incremental",
    "--tsBuildInfoFile",
    buildInfo,
    "-p",
    project,
  ]);
  const projectFailures = matchLines(tscRun.output, diagnostic, [
    "file",
    "line",
    "column",
    "code",
    "message",
  ]).map(({ file, line, column, code, message }) => ({
    file,
    line: Number(line),
    column: Number(column),
    ruleId: code,
    message,
    skillSection,
  }));
  const failures =
    projectFailures.length > 0 ? projectFailures : unexplainedExit("tsc", project, tscRun);
  if (failures.length === 0 && inputsFor(root, reads) === inputs) {
    rememberPassForKey(root, key, inputs);
  }
  return failures;
}

async function checkProjects(
  root: string,
  selectedProjects: readonly ProjectConfig[],
): Promise<Failure[]> {
  const results = await Promise.all(selectedProjects.map((project) => checkProject(root, project)));
  return results.flat();
}
