import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import type { AstroIntegrationLogger } from "astro";
import { buildIdFile } from "./build-id.ts";
import { formatFailure, type Failure, type Report } from "./check-failure.ts";

// The artifacts loader runs in another module graph than the integrations, so a build's failures
// meet in a file, its failure record, which the build names in its environment. Each build has a
// record of its own, so another build or Astro command in the checkout can't clear or add to it.
// It isn't under node_modules/.cache, which fixture repos share, or under .astro/, which is Astro's.
export const failureRecordVariable = "ARTIFACTORY_BUILD_FAILURES";

export const contentTypesFile = ".astro/content.d.ts";

export interface BuildFailures {
  report: Report;
  stopIfAny: (what: string) => void;
  whenClean: (write: () => Promise<void>) => Promise<void>;
}

export interface BuildResult {
  failures: Failure[];
  contentSynced: boolean;
  builtOutput: boolean;
}

export function failureRecordIn(root: string): string {
  return join(root, ".build", `failures-${crypto.randomUUID()}.json`);
}

export function buildFailures(logger: Pick<AstroIntegrationLogger, "error">): BuildFailures {
  const keptByThisCommand: Failure[] = [];
  const recorded = () => {
    const file = process.env[failureRecordVariable];
    return file === undefined ? keptByThisCommand : readFailures(file);
  };
  return {
    report: (failure) => {
      const file = process.env[failureRecordVariable];
      if (file === undefined) keptByThisCommand.push(failure);
      else writeFailures(file, [...readFailures(file), failure]);
      logger.error(formatFailure(failure));
    },
    stopIfAny: (what) => {
      const count = recorded().length;
      if (count > 0) {
        throw new Error(`${String(count)} ${count === 1 ? "failure" : "failures"} ${what}`);
      }
    },
    whenClean: async (write) => {
      if (recorded().length === 0) await write();
    },
  };
}

export function startBuild(root: string): void {
  writeFailures(process.env[failureRecordVariable] ?? ownRecord(root), []);
}

// `astro dev`, `astro check` and `astro sync` may run while a build runs in the same checkout, so
// one that inherits a build's record from its environment keeps its failures to itself.
export function keepFailuresToThisCommand(): void {
  Reflect.deleteProperty(process.env, failureRecordVariable);
}

// A build the check didn't start has no reader once it ends, so it takes its record away as it
// exits.
function ownRecord(root: string): string {
  const file = join(root, ".build", `failures-${String(process.pid)}.json`);
  process.env[failureRecordVariable] = file;
  process.once("exit", () => {
    rmSync(file, { force: true });
  });
  return file;
}

// A build whose only failures are broken components still built every other page, so the checks of
// the built pages run, each leaving the broken components' pages unchecked.
export function readBuildResult(root: string, record: string): BuildResult {
  const failures = readFailures(record);
  return {
    failures,
    contentSynced: existsSync(join(root, contentTypesFile)),
    builtOutput:
      existsSync(join(root, buildIdFile)) ||
      (failures.length > 0 && failures.every(({ ruleId }) => ruleId === "component-rule")),
  };
}

// Synchronous, so two failures reported at once can't each overwrite the other.
function readFailures(file: string): Failure[] {
  return existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as Failure[]) : [];
}

function writeFailures(file: string, failures: Failure[]): void {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(failures, null, 2)}\n`);
}
