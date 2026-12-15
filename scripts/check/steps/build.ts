import { rm } from "node:fs/promises";
import { join, relative } from "node:path";
import {
  contentTypesFile,
  failureRecordIn,
  failureRecordVariable,
  readBuildResult,
  type BuildResult,
} from "../../../src/build-failures.ts";
import type { Failure } from "../../../src/check-failure.ts";
import { artifactsFolderItems } from "../../../src/artifacts.ts";
import { runTool } from "../run-tool.ts";

interface LogRecord {
  message: string;
  label: string | null;
  level: string;
}

export async function build(root: string): Promise<BuildResult> {
  await rm(join(root, contentTypesFile), { force: true });
  const failureRecord = failureRecordIn(root);
  const astroBuild = await runTool(root, "astro", ["build", "--json"], {
    [failureRecordVariable]: failureRecord,
  });
  const { failures, contentSynced, builtOutput } = readBuildResult(root, failureRecord);
  await rm(failureRecord, { force: true });
  const { records, text } = splitLog(astroBuild.output);
  const unreported =
    astroBuild.exitCode !== 0 && failures.length === 0 ? [failureFromAstroError(root, text)] : [];
  const libraryIsEmpty = (await artifactsFolderItems(root)).length === 0;
  return {
    failures: [
      ...failures,
      ...unreported,
      ...warnings(records).filter(
        ({ message }) =>
          !(libraryIsEmpty && emptyLibraryWarnings.some((pattern) => pattern.test(message))),
      ),
    ],
    contentSynced,
    builtOutput,
  };
}

// Astro logs through its JSON logger, but prints the error that ends a build as plain text.
function splitLog(output: string): { records: LogRecord[]; text: string[] } {
  const records: LogRecord[] = [];
  const text: string[] = [];
  for (const line of output.split("\n")) {
    const record = logRecord(line);
    if (record === undefined) text.push(line);
    else records.push(record);
  }
  return { records, text };
}

function logRecord(line: string): LogRecord | undefined {
  if (!line.startsWith("{")) return undefined;
  try {
    const { message, label, level } = JSON.parse(line) as Partial<LogRecord>;
    return typeof message === "string" && typeof level === "string"
      ? { message, label: label ?? null, level }
      : undefined;
  } catch {
    return undefined;
  }
}

// An empty library is valid, but Astro warns about it: the glob loader finds no entries, or no
// `artifacts/` at all since git keeps no empty folder, and `getCollection` finds no collection.
const emptyLibraryWarnings = [
  /^The base directory ".*\/artifacts\/" does not exist\.$/,
  /^No files found matching "\*\/index\.mdx" in directory "artifacts"$/,
  /^The collection "artifacts" does not exist or is empty\./,
];

type Place = Pick<Failure, "file" | "line" | "column">;

const configStart: Place = { file: "astro.config.ts", line: 1, column: 1 };

function warnings(records: LogRecord[]): Failure[] {
  return records
    .filter(({ level }) => level === "warn")
    .map(({ label, message }) => ({
      ...configStart,
      ruleId: label === null ? "build-warning" : `build-warning/${label}`,
      message,
      skillSection: "Build failures",
    }));
}

function failureFromAstroError(root: string, text: string[]): Failure {
  const locationIndex = text.findIndex((line) => line.trim() === "Location:");
  const location = /^\s*(?<file>.+):(?<line>\d+):(?<column>\d+)$/.exec(
    text[locationIndex + 1] ?? "",
  )?.groups;
  const message = text
    .slice(0, locationIndex === -1 ? undefined : locationIndex)
    .findLast((line) => /^\S/.test(line))
    ?.trim();
  const place: Place =
    location?.file === undefined
      ? configStart
      : {
          file: relative(root, location.file),
          line: Math.max(1, Number(location.line)),
          column: Math.max(1, Number(location.column)),
        };
  return {
    ...place,
    ruleId: "build",
    message: message ?? "the build failed",
    skillSection: "Build failures",
  };
}
