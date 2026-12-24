import { readFile } from "node:fs/promises";
import { expect } from "vitest";
import type { FixtureRepo } from "./fixture-repo.ts";

export interface CheckEvidence {
  schemaVersion: number;
  scope: string;
  exitCode: number | null;
  source: { start: string | null; end: string | null; drifted: boolean | null; limit: string };
  failures: string[];
  steps: { name: string; state: string; reason: string | null }[];
}

export interface LocalStatus {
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

export async function statusOf(repo: FixtureRepo): Promise<LocalStatus> {
  const result = await repo.run("node", ["scripts/heavy-command.ts", "--status", "--json"]);
  expect(result.exitCode).toBe(0);
  return JSON.parse(result.stdout) as LocalStatus;
}

export async function evidence(repo: FixtureRepo) {
  const status = await statusOf(repo);
  expect(status.check.reportPath).not.toBeNull();
  const report = JSON.parse(await readFile(status.check.reportPath ?? "", "utf8")) as CheckEvidence;
  return { status, report };
}
