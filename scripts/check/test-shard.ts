import { closingBlock } from "../../src/check-failure.ts";
import { verdictSince } from "./changes-since.ts";
import { failureLines } from "./step.ts";
import { vitest } from "./steps/vitest.ts";
import { firstReadByTestsOfTheCheck, testsOfTheCheck } from "./vitest-partition.ts";

// CI runs the tests on several machines at once, each running one shard. Seconds each slow file
// took on a CI runner when last timed, so the shards end at about the same time. They decide only which shard runs
// a file: every test file is in exactly one, whether or not it is listed here.
const slowFiles: Record<string, number> = {
  "tests/check/check-evidence.test.ts": 160,
  "tests/check/check-caches.test.ts": 145,
  "tests/check/artifact-checks.test.ts": 88,
  "tests/check/reporting.test.ts": 60,
  "tests/check/valid-artifacts.test.ts": 35,
  "tests/check/artifact-failures.test.ts": 26,
  "tests/check/frontmatter.test.ts": 23,
  "tests/check/component-rules.test.ts": 15,
  "tests/stepping/stepper.test.ts": 15,
  "tests/stepping/stage.test.ts": 15,
  "tests/check/library-and-question-manifest.test.ts": 14,
  "tests/check/heavy-commands.test.ts": 12,
  "tests/check/public-access.test.ts": 12,
  "tests/check/artifact-pages.test.ts": 10,
  "tests/check/probe.test.ts": 10,
};
const otherFile = 2;

const secondsFor = (file: string): number => slowFiles[file] ?? otherFile;

// The slowest file left goes to the shard with the least to do.
function shardsOf(testFiles: string[], count: number): string[][] {
  const shards = Array.from({ length: count }, () => ({ files: [] as string[], seconds: 0 }));
  const slowestFirst = testFiles.toSorted(
    (a, b) => secondsFor(b) - secondsFor(a) || a.localeCompare(b),
  );
  for (const file of slowestFirst) {
    const shard = shards.reduce((least, next) => (next.seconds < least.seconds ? next : least));
    shard.files.push(file);
    shard.seconds += secondsFor(file);
  }
  return shards.map(({ files }) => files);
}

const [index = 0, count = 0] = (process.argv[2] ?? "").split("/").map(Number);
if (!(Number.isInteger(index) && Number.isInteger(count) && index >= 1 && index <= count)) {
  console.error("Usage: node scripts/check/test-shard.ts <shard>/<shards> [last passed commit]");
  process.exit(2);
}

// The tests of the check itself take the longest and test nothing of the site, so they run only when
// the check changed since a commit that passed. That commit either ran them or left them out the same
// way, so a change to the check can't slip through a run that skipped them.
const lastPassed = process.argv[3] ?? "";
const { affected, reason } =
  lastPassed === ""
    ? { affected: true, reason: "no passing run on this branch to compare with" }
    : await verdictSince(
        process.cwd(),
        lastPassed,
        (changed) => firstReadByTestsOfTheCheck(process.cwd(), changed),
        "the site's or another test's, which the tests of the check don't read",
      );
console.log(`The tests of the check ${affected ? "run" : "are skipped"}: ${reason}`);
if (!affected) for (const file of testsOfTheCheck) console.log(`  skipped ${file}`);

const failures = await vitest.run(process.cwd(), (allTestFiles) => {
  const testFiles = affected
    ? allTestFiles
    : allTestFiles.filter((file) => !testsOfTheCheck.includes(file));
  const files = shardsOf(testFiles, count)[index - 1] ?? [];
  console.log(`Running ${String(files.length)} of ${String(testFiles.length)} test files:`);
  for (const file of files) console.log(`  ${file}`);
  return files;
});
process.exitCode = failures.length === 0 ? 0 : 1;
console.log(["", ...closingBlock(failureLines(failures))].join("\n"));
