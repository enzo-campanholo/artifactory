import { formatFailure, type Failure } from "../../src/check-failure.ts";
import type { ToolRun } from "./run-tool.ts";

export interface Step {
  name: string;
  // Whether the step's result can depend on this file. A step that says so isn't run again while
  // every file it reads is as it was when the step last passed.
  reads?: (file: string, root: string) => boolean;
  // Custom input fingerprint for steps whose read set comes from a project graph rather than a
  // per-file predicate.
  inputs?: (root: string) => string;
  // Set false for steps that never read Astro's generated `.astro/*.d.ts` (for example, steps
  // running concurrently with `astro build`).
  readsGeneratedTypes?: boolean;
  run(root: string): Promise<Failure[]>;
}

export function platformFailure(
  file: string,
  ruleId: string,
  message: string,
  line = 1,
  column = 1,
): Failure {
  return { file, line, column, ruleId, message, skillSection: "Platform changes" };
}

export function unexplainedExit(tool: string, configFile: string, run: ToolRun): Failure[] {
  if (run.exitCode === 0) return [];
  console.log(run.output);
  return [
    platformFailure(
      configFile,
      tool,
      `exited with code ${String(run.exitCode)} without a failure the check could read; its output is printed above`,
    ),
  ];
}

function byPosition(a: Failure, b: Failure): number {
  return (
    a.file.localeCompare(b.file) ||
    a.line - b.line ||
    a.column - b.column ||
    formatFailure(a).localeCompare(formatFailure(b))
  );
}

export function failureLines(failures: Failure[]): string[] {
  return [...new Set(failures.toSorted(byPosition).map(formatFailure))];
}
