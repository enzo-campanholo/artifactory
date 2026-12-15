import { dirname, join, relative } from "node:path";
import ts from "typescript";
import type { Failure } from "../../../src/check-failure.ts";
import {
  buildImportGraph,
  hashRepoFiles,
  listGeneratedTypes,
  listRepoFiles,
  tsconfigFilesIn,
} from "../import-graph.ts";
import { matchLines } from "../match-lines.ts";
import { runTool } from "../run-tool.ts";
import { unexplainedExit, type Step } from "../step.ts";
import { isCode, passedWithKey, rememberPassForKey } from "../unchanged-inputs.ts";

const diagnostic =
  /^(?<file>\S.*)\((?<line>\d+),(?<column>\d+)\): error (?<code>TS\d+): (?<message>.*)$/;

interface ProjectConfig {
  readonly key: string;
  readonly project: string;
  readonly buildInfo: string;
  readonly skillSection: Failure["skillSection"];
}

const restrictedBuildProject: ProjectConfig = {
  key: "tsc-builds",
  project: "tsconfig.builds.json",
  buildInfo: "node_modules/.cache/tsc/builds.tsbuildinfo",
  skillSection: "Custom builds",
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
  },
  {
    key: "tsc-worker",
    project: "worker/tsconfig.json",
    buildInfo: "node_modules/.cache/tsc/worker.tsbuildinfo",
    skillSection: "Platform changes",
  },
  restrictedBuildProject,
];

function projectInputs(root: string, project: string): string {
  const repoFiles = listRepoFiles(root);
  const generatedTypes = listGeneratedTypes(root);
  const fallback = () =>
    hashRepoFiles(
      root,
      ["pnpm-lock.yaml", ...repoFiles.filter((file) => isCode(file)), ...generatedTypes],
      [process.version, project, "fallback"],
    );

  const tsconfigPath = join(root, project);
  const configFile = ts.readConfigFile(tsconfigPath, (path) => ts.sys.readFile(path));
  if (configFile.error !== undefined) return fallback();
  const parsed = ts.parseJsonConfigFileContent(
    configFile.config,
    ts.sys,
    dirname(tsconfigPath),
    undefined,
    tsconfigPath,
  );
  if (parsed.errors.length > 0) return fallback();

  const graphFiles = [...repoFiles, ...generatedTypes];
  const graph = buildImportGraph(root, graphFiles);
  const graphSet = new Set(graphFiles);
  const files = new Set<string>([
    "pnpm-lock.yaml",
    "package.json",
    "design-system/package.json",
    ...tsconfigFilesIn(repoFiles),
  ]);
  if (project === "tsconfig.json") {
    for (const generated of generatedTypes) {
      files.add(generated);
      const deps = graph.transitive(generated);
      if (deps.unresolved) return fallback();
      for (const dep of deps.files) {
        if (isCode(dep)) files.add(dep);
      }
    }
  }

  for (const absoluteFile of parsed.fileNames) {
    const rel = relative(root, absoluteFile).replaceAll("\\", "/");
    if (rel.startsWith("..")) return fallback();
    if (!graphSet.has(rel)) return fallback();
    const deps = graph.transitive(rel);
    if (deps.unresolved) return fallback();
    for (const dep of deps.files) {
      if (isCode(dep)) files.add(dep);
    }
  }

  return hashRepoFiles(root, [...files], [process.version, project]);
}

export const tsc: Step = {
  name: "tsc",
  reads: isCode,
  run: (root) => checkProjects(root, projects),
};

export const restrictedBuildTypes: Step = {
  name: "restricted build tsc",
  inputs: (root) => projectInputs(root, restrictedBuildProject.project),
  run: (root) => checkProjects(root, [restrictedBuildProject]),
};

async function checkProject(root: string, config: ProjectConfig): Promise<Failure[]> {
  const { key, project, buildInfo, skillSection } = config;
  const inputs = projectInputs(root, project);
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
  if (failures.length === 0 && projectInputs(root, project) === inputs) {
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
