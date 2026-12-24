import { closingBlock } from "../../src/check-failure.ts";
import { failureLines } from "./step.ts";
import { vitest } from "./steps/vitest.ts";

// CI runs the tests on several machines at once, each running one shard. Seconds each slow file
// took on a CI runner, so the shards end at about the same time. They decide only which shard runs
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
  console.error("Usage: node scripts/check/test-shard.ts <shard>/<shards>");
  process.exit(2);
}

const failures = await vitest.run(process.cwd(), (testFiles) => {
  const files = shardsOf(testFiles, count)[index - 1] ?? [];
  console.log(`Running ${String(files.length)} of ${String(testFiles.length)} test files:`);
  for (const file of files) console.log(`  ${file}`);
  return files;
});
process.exitCode = failures.length === 0 ? 0 : 1;
console.log(["", ...closingBlock(failureLines(failures))].join("\n"));
