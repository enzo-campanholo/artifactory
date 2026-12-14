import { existsSync, lstatSync, readFileSync, statSync } from "node:fs";
import { join, posix } from "node:path";
import ts from "typescript";
import { buildImportGraph, hashRepoFiles, listRepoFiles } from "../import-graph.ts";
import { runTool } from "../run-tool.ts";
import { platformFailure, unexplainedExit, type Step } from "../step.ts";

type IgnoreMatcher = (file: string) => boolean;

const ignoreCache = new Map<string, { stamp: string; ignored: IgnoreMatcher }>();

function ignoreMatcher(root: string): IgnoreMatcher {
  const path = join(root, ".prettierignore");
  try {
    const stat = statSync(path);
    const stamp = `${String(stat.mtimeMs)}:${String(stat.size)}`;
    const cached = ignoreCache.get(path);
    if (cached?.stamp === stamp) return cached.ignored;
    const patterns = readFileSync(path, "utf8")
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line !== "" && !line.startsWith("#"));
    const rules: IgnoreMatcher[] = [];
    for (const pattern of patterns) {
      // Negations or complex globs fall back conservatively to treating nothing as ignored.
      if (pattern.startsWith("!")) {
        const never: IgnoreMatcher = () => false;
        ignoreCache.set(path, { stamp, ignored: never });
        return never;
      }
      if (pattern.endsWith("/") && !/[*?[{]/.test(pattern)) {
        rules.push((file) => file.startsWith(pattern));
      } else if (/^\*\.[a-z0-9]+$/i.test(pattern)) {
        const ext = pattern.slice(1);
        rules.push((file) => file.endsWith(ext));
      } else if (!/[*?[{]/.test(pattern)) {
        rules.push((file) => file === pattern || file.startsWith(`${pattern}/`));
      } else {
        const never: IgnoreMatcher = () => false;
        ignoreCache.set(path, { stamp, ignored: never });
        return never;
      }
    }
    const ignored: IgnoreMatcher = (file) => rules.some((rule) => rule(file));
    ignoreCache.set(path, { stamp, ignored });
    return ignored;
  } catch {
    return () => false;
  }
}

function ownsCache(root: string): boolean {
  try {
    return !lstatSync(join(root, "node_modules/.cache")).isSymbolicLink();
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === "ENOENT";
  }
}

function localPluginPaths(
  root: string,
  configSource: string,
): { files: string[]; opaque: boolean } {
  const sourceFile = ts.createSourceFile(
    "prettier.config.ts",
    configSource,
    ts.ScriptTarget.Latest,
    false,
  );
  const files: string[] = [];
  let opaque = false;
  const visit = (node: ts.Node): void => {
    if (
      ts.isStringLiteralLike(node) &&
      (node.text.startsWith("./") || node.text.startsWith("../"))
    ) {
      const normalized = posix.normalize(node.text);
      if (normalized.startsWith("..") || !existsSync(join(root, normalized))) {
        opaque = true;
      } else {
        files.push(normalized);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  return { files, opaque };
}

// Prettier's own `--cache` does not hash plugin code, so incorporate `pnpm-lock.yaml`,
// `prettier.config.ts`, and any local plugins or modules it loads into the cache filename.
function configCacheKey(root: string): string | null {
  const configPath = join(root, "prettier.config.ts");
  let configSource: string;
  try {
    configSource = readFileSync(configPath, "utf8");
  } catch {
    return null;
  }
  const repoFiles = listRepoFiles(root);
  const graph = buildImportGraph(root, repoFiles);
  const configDeps = graph.transitive("prettier.config.ts");
  if (configDeps.unresolved || configDeps.dynamicImport) return null;

  const plugins = localPluginPaths(root, configSource);
  if (plugins.opaque) return null;
  const allFiles = new Set<string>([
    "pnpm-lock.yaml",
    "package.json",
    "prettier.config.ts",
    ...configDeps.files,
  ]);
  for (const pluginFile of plugins.files) {
    allFiles.add(pluginFile);
    if (repoFiles.includes(pluginFile)) {
      const pluginDeps = graph.transitive(pluginFile);
      if (pluginDeps.unresolved || pluginDeps.dynamicImport) return null;
      for (const dep of pluginDeps.files) allFiles.add(dep);
    }
  }
  return hashRepoFiles(root, [...allFiles], [process.version, "prettier-v1"]).slice(0, 16);
}

function cacheLocation(root: string): string | null {
  const key = configCacheKey(root);
  if (key === null) return null;
  if (ownsCache(root)) return `node_modules/.cache/prettier/cache-${key}`;
  // Fixture repos symlink `node_modules/.cache` to a shared folder but own their `.git/` directory,
  // so storing Prettier's content cache there avoids cross-worker races while speeding up repeated
  // checks in the same fixture repo.
  try {
    if (lstatSync(join(root, ".git")).isDirectory()) {
      return `.git/artifactory-prettier-cache-${key}`;
    }
  } catch {
    // Worktrees have a `.git` file, not a directory; skip caching if `.cache` is symlinked.
  }
  return null;
}

export const prettier: Step = {
  name: "Prettier",
  readsGeneratedTypes: false,
  reads(file, root) {
    if (file === ".prettierignore" || file === "prettier.config.ts" || file === "package.json") {
      return true;
    }
    return !ignoreMatcher(root)(file);
  },
  async run(root) {
    const location = cacheLocation(root);
    const cacheArgs =
      location === null
        ? []
        : ["--cache", "--cache-location", location, "--cache-strategy", "content"];
    const prettierRun = await runTool(root, "prettier", [...cacheArgs, "--list-different", "."]);
    if (prettierRun.exitCode > 1) {
      return unexplainedExit("prettier", "prettier.config.ts", prettierRun);
    }
    return prettierRun.stdout
      .split("\n")
      .filter((file) => file !== "")
      .map((file) => platformFailure(file, "prettier", "is not formatted; run `pnpm format`"));
  },
};
