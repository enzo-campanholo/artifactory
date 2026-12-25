import { readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  checkTimeout,
  createFixtureRepo,
  type CheckRun,
  type FixtureRepo,
} from "./fixture-repo.ts";

const cleanScoringTest = [
  'import { describe, expect, it } from "vitest";',
  'import { ping } from "./cache-callee.ts";',
  "",
  'describe("cached scoring probe", () => {',
  '  it("calls the imported helper", () => {',
  "    ping();",
  '    expect(new URL("https://example.com").href).toBe("https://example.com/");',
  "  });",
  "});",
  "",
].join("\n");

const cleanVitestProbe = [
  'import { describe, expect, it } from "vitest";',
  "",
  'describe("partitioned test probe", () => {',
  '  it("checks a literal", () => {',
  "    expect(1).toBe(1);",
  "  });",
  "});",
  "",
].join("\n");

const storeSetup = (value: string) =>
  `(globalThis as { setupProbe?: string }).setupProbe = ${JSON.stringify(value)};\nexport {};\n`;

const storeSetupProbe = [
  'import { describe, expect, it } from "vitest";',
  "",
  'describe("store setup probe", () => {',
  '  it("runs after the store project\'s setup file", () => {',
  '    expect((globalThis as { setupProbe?: string }).setupProbe).toBe("clean");',
  "  });",
  "});",
  "",
].join("\n");

const cleanCallee = "export function ping(): void {\n  return;\n}\n";

const cleanWorkerTsconfig = '{\n  "extends": "../../worker/tsconfig.json"\n}\n';

const cleanWorkerTest = [
  'import { describe, expect, it } from "vitest";',
  'import { rs256 } from "../../scripts/access-token.ts";',
  "",
  "function pick(value: string | undefined): string {",
  "  return value ?? rs256.name;",
  "}",
  "",
  'describe("cached worker probe", () => {',
  '  it("reads the shared token algorithm and checks a nullable value", () => {',
  '    expect(pick(undefined)).toBe("RSASSA-PKCS1-v1_5");',
  "  });",
  "});",
  "",
].join("\n");

const customPrettierPlugin = (output: string) =>
  [
    'export const languages = [{ name: "custom", parsers: ["custom"], extensions: [".custom"] }];',
    "export const parsers = {",
    '  custom: { parse: () => ({}), astFormat: "custom", locStart: () => 0, locEnd: () => 0 },',
    "};",
    `export const printers = { custom: { print: () => ${JSON.stringify(output)} } };`,
    "",
  ].join("\n");

describe("cached checks catch cross-project, nested-tsconfig, cross-file, global-script, plugin and test regressions", () => {
  let repo: FixtureRepo;
  let targetedRun: CheckRun;

  beforeAll(async () => {
    repo = await createFixtureRepo({
      "tests/scoring/cache-callee.ts": cleanCallee,
      "tests/scoring/sample.test.ts": cleanScoringTest,
      "tests/scoring/vitest-probe.test.ts": cleanVitestProbe,
      "tests/worker/tsconfig.json": cleanWorkerTsconfig,
      "tests/worker/build-id.json": '"fixture-build-id"\n',
      "tests/worker/question-manifest.json": "{}\n",
      "tests/worker/token.test.ts": cleanWorkerTest,
      "prettier-local-plugin.mjs": customPrettierPlugin("hello\n"),
      "prettier-probe.custom": "hello\n",
      "tests/store/page-per-test.ts": storeSetup("clean"),
      "tests/store/setup-probe.test.ts": storeSetupProbe,
    });
    const configPath = join(repo.root, "prettier.config.ts");
    const originalConfig = await readFile(configPath, "utf8");
    await writeFile(
      configPath,
      originalConfig.replace(
        'plugins: ["prettier-plugin-astro"]',
        'plugins: ["prettier-plugin-astro", "./prettier-local-plugin.mjs"]',
      ),
    );
    const warm = await repo.check();
    expect(warm.exitCode).toBe(0);
    expect(warm.summary).toEqual(["pnpm check: 0 failures"]);

    // Apply four independent mutations that do not touch each other's targets so one check run
    // verifies tsc-worker cross-directory tracking, ESLint cross-file invalidation, Prettier local
    // plugin invalidation, and Vitest test re-execution after a warm pass.
    const tokenFile = join(repo.root, "scripts/access-token.ts");
    const originalToken = await readFile(tokenFile, "utf8");
    const calleeFile = join(repo.root, "tests/scoring/cache-callee.ts");
    const pluginFile = join(repo.root, "prettier-local-plugin.mjs");
    const probeTestFile = join(repo.root, "tests/scoring/vitest-probe.test.ts");
    try {
      await writeFile(
        tokenFile,
        originalToken.replace(
          "function base64url(bytes: Uint8Array): string {",
          "function base64url(bytes: Uint8Array): string {\n  if (bytes.length > 1e9) return document.title;",
        ),
      );
      await writeFile(
        calleeFile,
        "export async function ping(): Promise<void> {\n  await Promise.resolve();\n}\n",
      );
      await writeFile(pluginFile, customPrettierPlugin("HELLO\n"));
      await writeFile(
        probeTestFile,
        cleanVitestProbe.replace("expect(1).toBe(1);", "expect(1).toBe(2);"),
      );
      targetedRun = await repo.check();
    } finally {
      await writeFile(tokenFile, originalToken);
      await writeFile(calleeFile, cleanCallee);
      await writeFile(pluginFile, customPrettierPlugin("hello\n"));
      await writeFile(probeTestFile, cleanVitestProbe);
    }
  }, checkTimeout);

  afterAll(() => repo.remove());

  it("catches a Worker type error in a script imported by tests/worker after a warm pass", () => {
    expect(targetedRun.exitCode).toBe(1);
    expect(
      targetedRun.summary.some(
        (line) => line.startsWith("scripts/access-token.ts:") && line.includes("error TS2584:"),
      ),
    ).toBe(true);
  });

  it("re-lints an untouched caller when an imported module changes its return type to a Promise", () => {
    expect(targetedRun.exitCode).toBe(1);
    expect(
      targetedRun.summary.some(
        (line) =>
          line.startsWith("tests/scoring/sample.test.ts:") &&
          line.includes("error @typescript-eslint/no-floating-promises:"),
      ),
    ).toBe(true);
  });

  it("re-runs Prettier on an untouched file when a local plugin changes", () => {
    expect(targetedRun.exitCode).toBe(1);
    expect(targetedRun.summary).toContain(
      "prettier-probe.custom:1:1 error prettier: is not formatted; run `pnpm format` (artifact skill: Platform changes)",
    );
  });

  it("re-runs an affected test when its file changes and catches the failure", () => {
    expect(targetedRun.exitCode).toBe(1);
    expect(
      targetedRun.summary.some(
        (line) =>
          line.startsWith("tests/scoring/vitest-probe.test.ts:") && line.includes("error vitest:"),
      ),
    ).toBe(true);
  });

  it(
    "re-lints files under a nested tsconfig when its compiler options change after a warm pass",
    async () => {
      const nestedTsconfig = join(repo.root, "tests/worker/tsconfig.json");
      try {
        await writeFile(
          nestedTsconfig,
          '{\n  "extends": "../../worker/tsconfig.json",\n  "compilerOptions": { "strictNullChecks": false }\n}\n',
        );
        const run = await repo.check();
        expect(run.exitCode).toBe(1);
        expect(
          run.summary.some(
            (line) =>
              line.startsWith("tests/worker/token.test.ts:") &&
              line.includes("error @typescript-eslint/"),
          ),
        ).toBe(true);
      } finally {
        await writeFile(nestedTsconfig, cleanWorkerTsconfig);
      }
    },
    checkTimeout,
  );

  // Neither change reaches the other's step: Vitest keys the store tests by what they and the Astro
  // config import, which leaves the global script out, and ESLint finds nothing wrong in the setup file.
  it(
    "re-lints files when a global script without imports or exports augments a global type, and re-runs the store tests when only their project's setup file changes",
    async () => {
      // Every run before put its files back, so the warm pass's results hold for all but these.
      const scriptFile = join(repo.root, "src/global-url-deprecation.ts");
      const storeSetupFile = join(repo.root, "tests/store/page-per-test.ts");
      try {
        await writeFile(scriptFile, "interface URL {\n  /** @deprecated */\n  href: string;\n}\n");
        await writeFile(storeSetupFile, storeSetup("changed"));
        const run = await repo.check();
        expect(run.exitCode).toBe(1);
        expect(
          run.summary.some(
            (line) =>
              line.startsWith("tests/scoring/sample.test.ts:") &&
              line.includes("error @typescript-eslint/no-deprecated:"),
          ),
        ).toBe(true);
        expect(
          run.summary.some(
            (line) =>
              line.startsWith("tests/store/setup-probe.test.ts:") && line.includes("error vitest:"),
          ),
        ).toBe(true);
      } finally {
        await rm(scriptFile, { force: true });
        await writeFile(storeSetupFile, storeSetup("clean"));
      }
    },
    checkTimeout,
  );
});
