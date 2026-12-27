import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  buildImportGraph,
  listGeneratedTypes,
  listRepoFiles,
  tsconfigFilesIn,
  type ImportGraph,
} from "./import-graph.ts";
import { isRunnableTest, pathsUnreadByTests } from "./seams.ts";

const cacheVersion = "v2";

// Shared configuration and test-runner infrastructure: any change here invalidates every test file.
const sharedGlobalFiles = new Set([
  "pnpm-lock.yaml",
  "package.json",
  "design-system/package.json",
  "pnpm-workspace.yaml",
  "vitest.config.ts",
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
// configs (verified against their invocations). Any other test under `tests/check/` or
// `tests/stepping/` conservatively depends on every platform file outside `tests/`.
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

// Tests of the check itself, which run it several times over a fixture repo and take the longest:
// what it runs again, what it remembers and what it records. The site is only something for it to
// check, so a change to the site that passes the check doesn't change their result.
export const testsOfTheCheck: readonly string[] = [
  "tests/check/check-caches.test.ts",
  "tests/check/check-evidence.test.ts",
];

// The site and the other tests. Everything else, a new kind of file included, counts as the check's.
const sitePrefixes = [
  "src/",
  "design-system/",
  "worker/",
  "migrations/",
  "public/",
  "assets/",
  "tests/",
  ".agents/",
  ".claude/",
  ...pathsUnreadByTests,
];

// Whether the tests of the check depend on a file: the check's scripts, the root's configs and every
// tsconfig, the lockfile and the workflow, the README.md one of those tests edits, and whatever the
// check, its build or those tests import from the site's side. No import leads to the content config,
// which Astro loads by its name, nor to the setup file every fixture repo gets a copy of.
function readByTestsOfTheCheck(graph: ImportGraph): (file: string) => boolean {
  const imported = new Set(
    [
      "scripts/check/main.ts",
      "scripts/heavy-command.ts",
      "astro.config.ts",
      "src/content.config.ts",
      "tests/store/page-per-test.ts",
      ...testsOfTheCheck,
    ].flatMap((entry) => graph.transitive(entry).files),
  );
  return (file) =>
    imported.has(file) ||
    sharedGlobalFiles.has(file) ||
    file === "README.md" ||
    tsconfigFilesIn([file]).length > 0 ||
    !(file.endsWith(".md") || sitePrefixes.some((prefix) => file.startsWith(prefix)));
}

export function firstReadByTestsOfTheCheck(
  root: string,
  files: readonly string[],
): string | undefined {
  return files.find(readByTestsOfTheCheck(buildImportGraph(root, listRepoFiles(root))));
}

function isKnownAreaFile(file: string): boolean {
  return (
    sharedGlobalFiles.has(file) ||
    knownAreaFiles.has(file) ||
    knownAreaPrefixes.some((prefix) => file.startsWith(prefix))
  );
}

function listReadableFiles(root: string): string[] {
  return listRepoFiles(root).filter(
    (file) => !pathsUnreadByTests.some((prefix) => file.startsWith(prefix)),
  );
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

  // Unmapped files and every tsconfig anywhere in the repo invalidate every test. So does code under
  // tests/ that no test imports: only the Vitest config can load it, as a project's setup file that
  // runs before each of its tests.
  const unmappedFiles = repoFiles.filter((file) => !isKnownAreaFile(file));
  const importedByTests = new Set(testFiles.flatMap((file) => graph.transitive(file).files));
  const loadedByConfig = repoFiles.filter(
    (file) =>
      file.startsWith("tests/") &&
      /\.(?:[cm]?[jt]sx?)$/.test(file) &&
      !isRunnableTest(file) &&
      !importedByTests.has(file),
  );
  const globalFiles = [
    ...sharedGlobalFiles,
    ...tsconfigFilesIn(repoFiles),
    ...unmappedFiles,
    ...loadedByConfig,
  ];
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

  const readByTheCheck = readByTestsOfTheCheck(graph);
  const allNonTestFiles = repoFiles.filter((file) => !file.startsWith("tests/"));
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
    } else if (testsOfTheCheck.includes(testFile)) {
      digest = testDeps.unresolved
        ? allReadableHash
        : createHash("sha256")
            .update(globalHash)
            .update("\0tests-of-the-check\0")
            .update(hashFileList(repoFiles.filter(readByTheCheck)))
            .digest("hex");
    } else {
      // Fixture check tests (including `reporting`, `artifact-checks`, `valid-artifacts`,
      // `browser-verification`, `tests/stepping/*` which runs `--artifacts-only`, and any new test
      // file) depend on every platform file outside `tests/` plus the fixture harness and their
      // own imports.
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
