import { mkdirSync } from "node:fs";
import { readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import type { Failure } from "../../../src/check-failure.ts";
import { atomicJson, readJson } from "../../heavy-state.ts";
import { runTool } from "../run-tool.ts";
import { pathsUnreadByTests, vitestStepName } from "../seams.ts";
import { platformFailure, unexplainedExit, type Step } from "../step.ts";
import { computeTestKeys } from "../vitest-partition.ts";

interface VitestReport {
  testResults: {
    name: string;
    status: string;
    message: string;
    assertionResults: {
      fullName: string;
      status: string;
      failureMessages: string[];
      location?: { line: number; column: number };
    }[];
  }[];
}

// A timed-out test's JSON report carries the stack Vitest saved when the test was declared, whose
// first line is this placeholder, instead of the timeout's message, which only the default reporter
// prints.
const placeholderStack = "Error: STACK_TRACE_ERROR";
const maxCachedEntries = 512;

function cachePath(root: string): string {
  return join(root, "node_modules/.cache/check-passed/vitest-files.json");
}

function readPassedKeys(root: string): string[] {
  try {
    const parsed = readJson(cachePath(root));
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item === "string") : [];
  } catch {
    return [];
  }
}

function rememberPassedKeys(root: string, fresh: string[]): void {
  if (fresh.length === 0) return;
  mkdirSync(join(root, "node_modules/.cache/check-passed"), { recursive: true });
  const existing = readPassedKeys(root);
  const freshSet = new Set(fresh);
  const merged = [...fresh, ...existing.filter((entry) => !freshSet.has(entry))].slice(
    0,
    maxCachedEntries,
  );
  atomicJson(cachePath(root), merged);
}

export const vitest = {
  name: vitestStepName,
  // The browser acceptance runs only when asked for, so a pass without it says nothing about it.
  ...(process.env.ARTIFACTORY_BROWSER_ACCEPTANCE === "1"
    ? {}
    : { reads: (file: string) => !pathsUnreadByTests.some((path) => file.startsWith(path)) }),
  async run(root: string, choose = (testFiles: string[]) => testFiles): Promise<Failure[]> {
    const browserAcceptance = process.env.ARTIFACTORY_BROWSER_ACCEPTANCE === "1";
    const forceAll = browserAcceptance || process.env.ARTIFACTORY_FULL_VITEST === "1";
    const before = computeTestKeys(root);
    if (before.testFiles.length === 0) return [];

    const cached = forceAll ? new Set<string>() : new Set(readPassedKeys(root));
    const selectedTests = choose(before.testFiles).filter((file) => {
      const key = before.keyByTest.get(file);
      return key === undefined || !cached.has(key);
    });
    if (selectedTests.length === 0) return [];

    const reportFile = join(tmpdir(), `artifactory-vitest-${String(process.pid)}.json`);
    const targetArgs = selectedTests.length === before.testFiles.length ? [] : selectedTests;
    // The default reporter too, because the JSON report drops the error of a hook inside a
    // `describe`: its file fails with an empty message and its tests are skipped.
    const vitestRun = await runTool(root, "vitest", [
      "run",
      "--reporter=json",
      `--outputFile.json=${reportFile}`,
      "--reporter=default",
      "--includeTaskLocation",
      ...targetArgs,
    ]);
    const report = await readFile(reportFile, "utf8").catch(() => undefined);
    await rm(reportFile, { force: true });
    if (report === undefined) return unexplainedExit("vitest", "vitest.config.ts", vitestRun);
    const { testResults } = JSON.parse(report) as VitestReport;
    console.log(`Vitest ran ${String(testResults.length)} files: ${resultCounts(testResults)}`);
    let printed = false;
    const printReport = () => {
      if (!printed) console.log(vitestRun.output);
      printed = true;
    };
    const failures = testResults.flatMap(({ name, status, message, assertionResults }) => {
      const file = relative(root, name);
      const failedTests = assertionResults.filter((test) => test.status === "failed");
      if (status === "failed" && failedTests.length === 0) {
        printReport();
        return [
          platformFailure(
            file,
            "vitest",
            firstLine(message) ||
              "failed outside its tests, in a hook or on import; Vitest's report is printed above",
          ),
        ];
      }
      return failedTests.map((test) => {
        let reason = firstLine(test.failureMessages[0] ?? "failed");
        if (reason === placeholderStack) {
          printReport();
          reason =
            "timed out, or failed with a message Vitest's JSON report drops; Vitest's report is printed above";
        }
        return platformFailure(
          file,
          "vitest",
          `${test.fullName}: ${reason}`,
          test.location?.line,
          test.location?.column,
        );
      });
    });

    if (!browserAcceptance && vitestRun.exitCode === 0 && failures.length === 0) {
      const passedFiles = new Set(
        testResults
          .filter(({ status }) => status === "passed")
          .map(({ name }) => relative(root, name).replaceAll("\\", "/")),
      );
      const after = computeTestKeys(root);
      const newlyPassed: string[] = [];
      for (const file of selectedTests) {
        if (!passedFiles.has(file)) continue;
        const keyBefore = before.keyByTest.get(file);
        if (keyBefore !== undefined && after.keyByTest.get(file) === keyBefore) {
          newlyPassed.push(keyBefore);
        }
      }
      rememberPassedKeys(root, newlyPassed);
    }

    return failures.length > 0
      ? failures
      : unexplainedExit("vitest", "vitest.config.ts", vitestRun);
  },
} satisfies Step;

function resultCounts(testResults: VitestReport["testResults"]): string {
  const statuses = testResults.flatMap((file) => file.assertionResults.map((test) => test.status));
  return [...new Set(statuses)]
    .sort()
    .map((status) => `${String(statuses.filter((other) => other === status).length)} ${status}`)
    .join(", ");
}

function firstLine(text: string): string {
  return text.trim().split("\n")[0] ?? "";
}
