import { readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eslint } from "../../scripts/check/steps/eslint.ts";
import { computeTestKeys } from "../../scripts/check/vitest-partition.ts";
import { checkTimeout, createFixtureRepo, succeeds, type FixtureRepo } from "./fixture-repo.ts";

describe("ESLint dependency-aware cache", () => {
  let repo: FixtureRepo;

  beforeAll(async () => {
    repo = await createFixtureRepo({
      "src/cache-callee.ts": "export function ping(): void {\n  return;\n}\n",
      "src/cache-caller.ts":
        'import { ping } from "./cache-callee.ts";\n\nexport function run(): void {\n  ping();\n}\n',
    });
    await succeeds(repo.run(join(repo.root, "node_modules/.bin/astro"), ["sync"]));
  }, checkTimeout);

  afterAll(() => repo.remove());

  it(
    "re-lints a caller when an imported module changes its return type to a Promise",
    async () => {
      const clean = await eslint.run(repo.root);
      expect(clean).toEqual([]);

      await writeFile(
        join(repo.root, "src/cache-callee.ts"),
        "export async function ping(): Promise<void> {\n  await Promise.resolve();\n}\n",
      );
      const afterTypeChange = await eslint.run(repo.root);
      expect(
        afterTypeChange.some(
          (failure) =>
            failure.file === "src/cache-caller.ts" &&
            failure.ruleId === "@typescript-eslint/no-floating-promises",
        ),
      ).toBe(true);
    },
    checkTimeout,
  );
});

describe("Vitest conservative test partitioning", () => {
  let repo: FixtureRepo;
  let baseline: Map<string, string>;

  beforeAll(async () => {
    repo = await createFixtureRepo({
      "tests/scoring/sample.test.ts":
        'import { mark } from "@artifactory/design-system/scoring";\nexport const check = mark;\n',
      "tests/store/sample.test.ts":
        'import { startStore } from "@artifactory/design-system/state";\nexport const check = startStore;\n',
      "tests/worker/sample.test.ts": 'import "../../worker/index.ts";\n',
      "tests/check/fixture-repo.ts": "export const fixture = true;\n",
      "tests/check/probe.test.ts": "export const probe = true;\n",
      "tests/check/reporting.test.ts": "export const reporting = true;\n",
    });
    baseline = computeTestKeys(repo.root).keyByTest;
  }, checkTimeout);

  afterAll(() => repo.remove());

  function changedTests(): string[] {
    const current = computeTestKeys(repo.root).keyByTest;
    return [...current.entries()]
      .filter(([file, key]) => baseline.get(file) !== key)
      .map(([file]) => file)
      .sort();
  }

  it("re-runs only the edited scoring test when a single test file changes", async () => {
    const file = join(repo.root, "tests/scoring/sample.test.ts");
    const original =
      'import { mark } from "@artifactory/design-system/scoring";\nexport const check = mark;\n';
    try {
      await writeFile(file, `${original}\n// edited\n`);
      expect(changedTests()).toEqual(["tests/scoring/sample.test.ts"]);
    } finally {
      await writeFile(file, original);
    }
  });

  it("re-runs scoring, store, worker and fixture-check tests on a shared scoring change while skipping unrelated script tests", async () => {
    const file = join(repo.root, "design-system/src/scoring.ts");
    const original = await readFile(file, "utf8");
    try {
      await writeFile(file, `${original}\n// edited\n`);
      const changed = changedTests();
      expect(changed).toContain("tests/scoring/sample.test.ts");
      expect(changed).toContain("tests/store/sample.test.ts");
      expect(changed).toContain("tests/worker/sample.test.ts");
      expect(changed).toContain("tests/check/reporting.test.ts");
      expect(changed).not.toContain("tests/check/probe.test.ts");
    } finally {
      await writeFile(file, original);
    }
  });

  it("invalidates every test when an unmapped root file is added or shared config changes", async () => {
    const allTests = [...baseline.keys()].sort();
    const unmapped = join(repo.root, "unknown-top-level.cfg");
    try {
      await writeFile(unmapped, "value=1\n");
      expect(changedTests()).toEqual(allTests);
    } finally {
      await rm(unmapped, { force: true });
    }
  });
});
