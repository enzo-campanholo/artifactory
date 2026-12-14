import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { buildImportGraph, type ImportGraph } from "./import-graph.ts";
import { isRunnableTest, pathsUnreadByTests } from "./seams.ts";

const cacheVersion = "v1";

// Shared configuration and test-runner infrastructure: any change here invalidates every test file.
const sharedGlobalFiles = new Set([
  "pnpm-lock.yaml",
  "package.json",
  "design-system/package.json",
  "pnpm-workspace.yaml",
  "vitest.config.ts",
  "tsconfig.json",
  "worker/tsconfig.json",
  "tsconfig.builds.json",
  "astro.config.ts",
  "scripts/access-keys.ts",
  "scripts/check/seams.ts",
  "scripts/check/steps/vitest.ts",
  "scripts/check/vitest-partition.ts",
  "scripts/check/import-graph.ts",
]);

const knownAreaPrefixes = [
  "src/",
  "design-system/",
  "worker/",
  "migrations/",
  "scripts/",
  "tests/",
  ".github/",
  ".agents/",
];
const knownAreaFiles = new Set([
  "wrangler.jsonc",
  "eslint.config.ts",
  "prettier.config.ts",
  ".prettierignore",
  "knip.ts",
  "flake.nix",
  "flake.lock",
  ".gitignore",
  "README.md",
  "CLAUDE.md",
  "AGENTS.md",
  "CODING_STANDARDS.md",
  "GLOSSARY.md",
]);

// Subprocess-focused check tests whose runtime inputs are strictly bounded to specific scripts and
// configs (verified against their invocations). Any other test under `tests/check/` conservatively
// depends on every platform file outside `tests/`.
const targetedCheckScripts: Record<string, readonly string[]> = {
  "tests/check/heavy-commands.test.ts": [
    "scripts/heavy",
    "scripts/heavy-command.ts",
    "tests/check/fixture-repo.ts",
  ],
  "tests/check/probe.test.ts": [
    "scripts/probe.ts",
    "scripts/deploy-config.ts",
    "wrangler.jsonc",
    "tests/check/fixture-repo.ts",
  ],
  "tests/check/public-access.test.ts": [
    "scripts/public-access.ts",
    "scripts/deploy-config.ts",
    "wrangler.jsonc",
    "tests/check/fixture-repo.ts",
  ],
  "tests/check/slug-refusals.test.ts": [
    "scripts/new.ts",
    "scripts/rename.ts",
    "tests/check/fixture-repo.ts",
  ],
};

function isKnownAreaFile(file: string): boolean {
  return (
    sharedGlobalFiles.has(file) ||
    knownAreaFiles.has(file) ||
    knownAreaPrefixes.some((prefix) => file.startsWith(prefix))
  );
}

function listReadableFiles(root: string): string[] {
  return execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard", "-z"], {
    cwd: root,
    encoding: "utf8",
    maxBuffer: 32 * 1024 * 1024,
  })
    .split("\0")
    .filter((file) => file !== "" && !pathsUnreadByTests.some((prefix) => file.startsWith(prefix)))
    .sort();
}

function listGeneratedTypes(root: string): string[] {
  const astroDir = join(root, ".astro");
  if (!existsSync(astroDir)) return [];
  return readdirSync(astroDir, { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".d.ts"))
    .map((file) => `.astro/${file}`)
    .sort();
}

function transitiveAll(
  graph: ImportGraph,
  entries: readonly string[],
  repoSet: ReadonlySet<string>,
): { files: string[]; opaque: boolean } {
  const collected = new Set<string>();
  let opaque = false;
  for (const entry of entries) {
    if (!repoSet.has(entry)) {
      opaque = true;
      continue;
    }
    const deps = graph.transitive(entry);
    if (deps.unresolved || deps.dynamicImport) opaque = true;
    for (const file of deps.files) collected.add(file);
  }
  return { files: [...collected], opaque };
}

export function computeTestKeys(root: string): {
  testFiles: string[];
  keyByTest: Map<string, string>;
} {
  const repoFiles = listReadableFiles(root);
  const repoSet = new Set(repoFiles);
  const testFiles = repoFiles.filter(isRunnableTest);
  if (testFiles.length === 0) return { testFiles, keyByTest: new Map() };

  const generatedTypes = listGeneratedTypes(root);
  const graph = buildImportGraph(root, repoFiles);
  const contentHashCache = new Map<string, string>();

  const hashFile = (file: string): string => {
    const cached = contentHashCache.get(file);
    if (cached !== undefined) return cached;
    const hash = createHash("sha256");
    try {
      hash.update(readFileSync(join(root, file)));
    } catch (error) {
      const { code } = error as NodeJS.ErrnoException;
      if (code !== "ENOENT" && code !== "EISDIR") throw error;
      hash.update(code);
    }
    const digest = hash.digest("hex");
    contentHashCache.set(file, digest);
    return digest;
  };

  const hashFileList = (files: readonly string[]): string => {
    const hash = createHash("sha256");
    for (const file of [...new Set(files)].sort()) {
      hash.update(`\0${file}\0${hashFile(file)}`);
    }
    return hash.digest("hex");
  };

  // Unmapped files are conservatively added to the global set so any new or unrecognized file
  // invalidates every test.
  const unmappedFiles = repoFiles.filter((file) => !isKnownAreaFile(file));
  const globalFiles = [...sharedGlobalFiles, ...unmappedFiles];
  const globalHash = createHash("sha256")
    .update(cacheVersion)
    .update("\0")
    .update(process.version)
    .update("\0")
    .update(hashFileList(globalFiles))
    .digest("hex");

  const allReadableHash = createHash("sha256")
    .update(globalHash)
    .update("\0all\0")
    .update(hashFileList([...repoFiles, ...generatedTypes]))
    .digest("hex");

  const allNonTestFiles = repoFiles.filter((file) => !file.startsWith("tests/"));
  const platformAndDesignFiles = repoFiles.filter(
    (file) => file.startsWith("src/") || file.startsWith("design-system/"),
  );
  const workerAndMigrationsFiles = repoFiles.filter(
    (file) =>
      file.startsWith("worker/") ||
      file.startsWith("migrations/") ||
      file === "wrangler.jsonc" ||
      file === "tests/worker/build-id.json" ||
      file === "tests/worker/question-manifest.json" ||
      file === "tests/worker/env.d.ts",
  );
  const workerTransitive = transitiveAll(
    graph,
    workerAndMigrationsFiles.filter((file) => /\.(?:[cm]?[jt]sx?)$/.test(file)),
    repoSet,
  );
  const astroConfigTransitive = transitiveAll(graph, ["astro.config.ts"], repoSet);
  const designAndSrcAmbient = repoFiles.filter(
    (file) =>
      (file.startsWith("src/") || file.startsWith("design-system/")) && file.endsWith(".d.ts"),
  );

  const keyByTest = new Map<string, string>();
  for (const testFile of testFiles) {
    const testDeps = graph.transitive(testFile);
    let digest: string;

    if (testFile.startsWith("tests/scoring/")) {
      digest =
        testDeps.unresolved || testDeps.dynamicImport
          ? allReadableHash
          : createHash("sha256")
              .update(globalHash)
              .update("\0scoring\0")
              .update(hashFileList(testDeps.files))
              .digest("hex");
    } else if (testFile.startsWith("tests/store/")) {
      digest =
        testDeps.unresolved || testDeps.dynamicImport || astroConfigTransitive.opaque
          ? allReadableHash
          : createHash("sha256")
              .update(globalHash)
              .update("\0store\0")
              .update(
                hashFileList([
                  ...astroConfigTransitive.files,
                  ...designAndSrcAmbient,
                  ...generatedTypes,
                  ...testDeps.files,
                ]),
              )
              .digest("hex");
    } else if (testFile.startsWith("tests/worker/")) {
      digest =
        testDeps.unresolved || testDeps.dynamicImport || workerTransitive.opaque
          ? allReadableHash
          : createHash("sha256")
              .update(globalHash)
              .update("\0worker\0")
              .update(
                hashFileList([
                  ...workerAndMigrationsFiles,
                  ...workerTransitive.files,
                  ...testDeps.files,
                ]),
              )
              .digest("hex");
    } else if (testFile.startsWith("tests/stepping/")) {
      // Stepping tests build real Astro pages via `tests/stepping/built-page.ts`, which uses a
      // dynamic `import()` on the built `dist/` bundle, so depend on all `src/` and `design-system/`
      // files plus the fixture harness and the test's own static imports.
      digest = testDeps.unresolved
        ? allReadableHash
        : createHash("sha256")
            .update(globalHash)
            .update("\0stepping\0")
            .update(
              hashFileList([
                ...platformAndDesignFiles,
                "tests/check/fixture-repo.ts",
                ...testDeps.files,
              ]),
            )
            .digest("hex");
    } else if (testFile in targetedCheckScripts) {
      const extraEntries = targetedCheckScripts[testFile] ?? [];
      const extraDeps = transitiveAll(graph, extraEntries, repoSet);
      digest =
        testDeps.unresolved || testDeps.dynamicImport || extraDeps.opaque
          ? allReadableHash
          : createHash("sha256")
              .update(globalHash)
              .update("\0targeted-check\0")
              .update(hashFileList([...extraEntries, ...extraDeps.files, ...testDeps.files]))
              .digest("hex");
    } else {
      // Fixture check tests (including `reporting`, `artifact-checks`, `valid-artifacts`,
      // `browser-verification`, and any new test file) depend on every platform file outside
      // `tests/` plus the fixture harness and their own imports.
      digest = testDeps.unresolved
        ? allReadableHash
        : createHash("sha256")
            .update(globalHash)
            .update("\0fixture-check\0")
            .update(
              hashFileList([
                ...allNonTestFiles,
                ...generatedTypes,
                "tests/check/fixture-repo.ts",
                ...testDeps.files,
              ]),
            )
            .digest("hex");
    }

    keyByTest.set(testFile, `${testFile}\0${digest}`);
  }

  return { testFiles, keyByTest };
}
