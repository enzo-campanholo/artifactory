import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, realpathSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { atomicJson, readJson } from "../../heavy-state.ts";
import { buildImportGraph } from "../import-graph.ts";
import { runTool } from "../run-tool.ts";
import { platformFailure, unexplainedExit, type Step } from "../step.ts";
import { isCode } from "../unchanged-inputs.ts";

interface EslintResult {
  filePath: string;
  messages: { ruleId: string | null; message: string; line?: number; column?: number }[];
}

type TsProject = "platform" | "worker" | "builds";

const cacheVersion = "v1";
const maxCachedEntries = 2048;
const ignoredPrefixes = ["dist/", ".astro/", ".claude/", "artifacts/", "sources/", "node_modules/"];
const lintableExtension = /\.(?:astro|[cm]?[jt]sx?)$/;
const catalogBuildPattern = /^design-system\/catalog\/[^/]+\.build\.ts$/;
const ambientDeclaration = /\bdeclare\s+(?:global|module)\b/;
const globalAugmentation = /\bdeclare\s+global\b/;
const astroTypeReference = /astro:|\bAstro\b|\bApp\b|import\.meta\.env/;
const globalConfigFiles = [
  "pnpm-lock.yaml",
  "eslint.config.ts",
  "package.json",
  "design-system/package.json",
  "tsconfig.json",
  "tsconfig.builds.json",
  "worker/tsconfig.json",
];

function isIgnored(file: string): boolean {
  return ignoredPrefixes.some((prefix) => file.startsWith(prefix));
}

function projectOf(file: string): TsProject {
  if (catalogBuildPattern.test(file)) return "builds";
  if (file.startsWith("worker/") || file.startsWith("tests/worker/")) return "worker";
  return "platform";
}

function listRepoFiles(root: string): string[] {
  return execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard", "-z"], {
    cwd: root,
    encoding: "utf8",
    maxBuffer: 32 * 1024 * 1024,
  })
    .split("\0")
    .filter((file) => file !== "")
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

function computeFileKeys(root: string): {
  lintableFiles: string[];
  keyByFile: Map<string, string>;
} {
  const repoFiles = listRepoFiles(root);
  const generatedTypes = listGeneratedTypes(root);
  const contentHashCache = new Map<string, string>();
  const textCache = new Map<string, string | null>();

  const readText = (file: string): string | null => {
    const cached = textCache.get(file);
    if (cached !== undefined) return cached;
    try {
      const text = readFileSync(join(root, file), "utf8");
      textCache.set(file, text);
      return text;
    } catch {
      textCache.set(file, null);
      return null;
    }
  };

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

  const globalHash = createHash("sha256")
    .update(cacheVersion)
    .update("\0")
    .update(process.version)
    .update("\0")
    .update(hashFileList(globalConfigFiles))
    .digest("hex");

  const lintableFiles = repoFiles.filter(
    (file) => !isIgnored(file) && lintableExtension.test(file),
  );
  const graph = buildImportGraph(root, repoFiles);

  const projectFiles: Record<TsProject, string[]> = { platform: [], worker: [], builds: [] };
  const ambientFiles: Record<TsProject, string[]> = {
    platform: [],
    worker: [],
    builds: [],
  };
  // `.astro/*.d.ts` files that only declare `astro:*` modules or `namespace App` can affect
  // `.astro` files, `src/` files, or files referencing `astro:` / `App` / `Astro` /
  // `import.meta.env`. Any generated `.d.ts` with `declare global` stays in the full platform
  // ambient set.
  const astroScopedAmbient: string[] = [];
  for (const file of generatedTypes) {
    const text = readText(file);
    if (text === null || globalAugmentation.test(text)) {
      ambientFiles.platform.push(file);
    } else {
      astroScopedAmbient.push(file);
    }
  }

  // `.astro/content.d.ts` imports `../src/content.config.js`, so its schema types feed ambient
  // `astro:content` types for Astro-aware files.
  if (repoFiles.includes("src/content.config.ts")) {
    const configDeps = graph.transitive("src/content.config.ts");
    astroScopedAmbient.push(...configDeps.files);
  }

  for (const file of repoFiles) {
    if (isIgnored(file) || !isCode(file)) continue;
    const project = projectOf(file);
    projectFiles[project].push(file);
    if (file.endsWith(".d.ts")) {
      ambientFiles[project].push(file);
    } else if (lintableExtension.test(file)) {
      const text = readText(file);
      if (text !== null && ambientDeclaration.test(text)) {
        ambientFiles[project].push(file);
      }
    }
  }

  const ambientHash: Record<TsProject, string> = {
    platform: hashFileList(ambientFiles.platform),
    worker: hashFileList(ambientFiles.worker),
    builds: hashFileList(ambientFiles.builds),
  };
  const astroAmbientHash = hashFileList(astroScopedAmbient);
  const fullProjectHash: Record<TsProject, string> = {
    platform: hashFileList(projectFiles.platform),
    worker: hashFileList(projectFiles.worker),
    builds: hashFileList(projectFiles.builds),
  };

  const usesAstroTypes = (files: readonly string[]): boolean =>
    files.some((file) => {
      if (file.endsWith(".astro") || file.startsWith("src/")) return true;
      const text = readText(file);
      return text === null || astroTypeReference.test(text);
    });

  const keyByFile = new Map<string, string>();
  for (const file of lintableFiles) {
    const project = projectOf(file);
    const deps = graph.transitive(file);
    // Static type checking never resolves non-literal dynamic `import(expr)` to files on disk
    // (TypeScript always types it as `Promise<any>`), so only unresolved static imports fall back
    // to hashing the whole project.
    const depDigest = deps.unresolved ? fullProjectHash[project] : hashFileList(deps.files);
    const extraAmbient =
      project === "platform" && (deps.unresolved || usesAstroTypes(deps.files))
        ? astroAmbientHash
        : "";
    const digest = createHash("sha256")
      .update(globalHash)
      .update("\0")
      .update(project)
      .update("\0")
      .update(ambientHash[project])
      .update("\0")
      .update(extraAmbient)
      .update("\0")
      .update(depDigest)
      .digest("hex");
    keyByFile.set(file, `${file}\0${digest}`);
  }

  return { lintableFiles, keyByFile };
}

function cachePath(root: string): string {
  return join(root, "node_modules/.cache/check-passed/eslint-files.json");
}

function readKeyList(path: string): string[] {
  try {
    const parsed = readJson(path);
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item === "string") : [];
  } catch {
    return [];
  }
}

function readPassedKeys(root: string): Set<string> {
  const keys = readKeyList(cachePath(root));
  // Fixture repos symlink node_modules/.cache to `<main>/node_modules/.cache/fixture-repos`.
  // Reading the main repo's content-addressed clean file keys avoids re-linting unchanged platform
  // files inside fixture checks.
  try {
    const cacheDir = join(root, "node_modules/.cache");
    if (lstatSync(cacheDir).isSymbolicLink()) {
      const parentCache = dirname(realpathSync(cacheDir));
      keys.push(...readKeyList(join(parentCache, "check-passed/eslint-files.json")));
    }
  } catch {
    // Missing or unreadable parent cache simply lints fresh.
  }
  return new Set(keys);
}

function rememberPassedKeys(root: string, fresh: string[]): void {
  if (fresh.length === 0) return;
  mkdirSync(join(root, "node_modules/.cache/check-passed"), { recursive: true });
  const existing = readKeyList(cachePath(root));
  const freshSet = new Set(fresh);
  const merged = [...fresh, ...existing.filter((entry) => !freshSet.has(entry))].slice(
    0,
    maxCachedEntries,
  );
  atomicJson(cachePath(root), merged);
}

export const eslint: Step = {
  name: "ESLint",
  // eslint.config.ts ignores artifacts/.
  reads: (file) => isCode(file) && !file.startsWith("artifacts/"),
  async run(root) {
    const before = computeFileKeys(root);
    const cached = readPassedKeys(root);
    const dirtyFiles = before.lintableFiles.filter((file) => {
      const key = before.keyByFile.get(file);
      return key === undefined || !cached.has(key);
    });
    if (dirtyFiles.length === 0) return [];

    const args =
      dirtyFiles.length === before.lintableFiles.length
        ? ["--format", "json", "."]
        : ["--format", "json", "--no-warn-ignored", ...dirtyFiles];
    const lint = await runTool(root, "eslint", args);
    if (!lint.stdout.startsWith("[")) return unexplainedExit("eslint", "eslint.config.ts", lint);
    const results = JSON.parse(lint.stdout) as EslintResult[];
    const failures = results.flatMap(({ filePath, messages }) =>
      messages.map((message) =>
        platformFailure(
          relative(root, filePath),
          message.ruleId ?? "eslint",
          message.message,
          message.line,
          message.column,
        ),
      ),
    );
    if (lint.exitCode <= 1) {
      const failedFiles = new Set(
        results
          .filter(({ messages }) => messages.length > 0)
          .map(({ filePath }) => relative(root, filePath).replaceAll("\\", "/")),
      );
      const lintedFiles = new Set(
        results.map(({ filePath }) => relative(root, filePath).replaceAll("\\", "/")),
      );
      const after = computeFileKeys(root);
      const newlyPassed: string[] = [];
      for (const file of dirtyFiles) {
        if (failedFiles.has(file) || !lintedFiles.has(file)) continue;
        const keyBefore = before.keyByFile.get(file);
        if (keyBefore !== undefined && after.keyByFile.get(file) === keyBefore) {
          newlyPassed.push(keyBefore);
        }
      }
      rememberPassedKeys(root, newlyPassed);
    }
    return failures;
  },
};
