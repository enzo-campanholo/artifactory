import { readFileSync } from "node:fs";
import { join, posix } from "node:path";
import ts from "typescript";

interface ModuleDependencies {
  readonly files: readonly string[];
  readonly unresolved: boolean;
  readonly dynamicImport: boolean;
}

export interface ImportGraph {
  transitive(entry: string): ModuleDependencies;
}

interface DirectEdges {
  readonly files: readonly string[];
  readonly unresolved: boolean;
  readonly dynamicImport: boolean;
}

const codeExtensions = /\.(?:[cm]?[jt]sx?)$/;
const extensionFallbacks = [
  ".ts",
  ".tsx",
  ".mts",
  ".cts",
  ".js",
  ".mjs",
  ".cjs",
  ".jsx",
  ".astro",
  ".mdx",
  ".json",
  ".d.ts",
];
const indexFallbacks = [
  "/index.ts",
  "/index.tsx",
  "/index.mts",
  "/index.js",
  "/index.mjs",
  "/index.astro",
  "/index.d.ts",
];
const jsToTsMap: readonly [string, readonly string[]][] = [
  [".js", [".ts", ".tsx", ".d.ts"]],
  [".mjs", [".mts", ".d.mts"]],
  [".cjs", [".cts", ".d.cts"]],
  [".jsx", [".tsx", ".ts"]],
];
const dynamicCallHint = /\b(?:import|require)\s*\(/;
const astroScriptBlock = /<script\b[^>]*>([\s\S]*?)<\/script>/gi;
const cssImportPattern = /@import\s+(?:url\(\s*)?["']([^"']+)["']/g;

function collectExportTargets(value: unknown, targets: string[]): void {
  if (typeof value === "string") {
    targets.push(value);
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) collectExportTargets(item, targets);
    return;
  }
  if (typeof value === "object" && value !== null) {
    for (const entry of Object.values(value)) collectExportTargets(entry, targets);
  }
}

function readDesignSystemExports(root: string): Map<string, string[]> | null {
  try {
    const raw = JSON.parse(readFileSync(join(root, "design-system/package.json"), "utf8")) as {
      exports?: unknown;
    };
    const exportsField = raw.exports;
    if (typeof exportsField !== "object" || exportsField === null) return null;
    const map = new Map<string, string[]>();
    for (const [subpath, target] of Object.entries(exportsField)) {
      const targets: string[] = [];
      collectExportTargets(target, targets);
      map.set(subpath, targets);
    }
    return map;
  } catch {
    return null;
  }
}

function hasTsconfigPaths(root: string): boolean {
  for (const config of ["tsconfig.json", "worker/tsconfig.json", "tsconfig.builds.json"]) {
    try {
      const parsed = ts.readConfigFile(join(root, config), (path) => ts.sys.readFile(path));
      if (parsed.error !== undefined) return true;
      const compilerOptions = (parsed.config as { compilerOptions?: { paths?: unknown } })
        .compilerOptions;
      if (
        compilerOptions?.paths !== undefined &&
        typeof compilerOptions.paths === "object" &&
        compilerOptions.paths !== null &&
        Object.keys(compilerOptions.paths).length > 0
      ) {
        return true;
      }
    } catch {
      return true;
    }
  }
  return false;
}

function hasDynamicNonLiteralImport(fileName: string, source: string): boolean {
  if (!dynamicCallHint.test(source)) return false;
  const sourceFile = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, false);
  let dynamic = false;
  const visit = (node: ts.Node): void => {
    if (dynamic) return;
    if (ts.isCallExpression(node)) {
      const isDynamicImport = node.expression.kind === ts.SyntaxKind.ImportKeyword;
      const isRequire = ts.isIdentifier(node.expression) && node.expression.text === "require";
      if (isDynamicImport || isRequire) {
        const first = node.arguments[0];
        if (first === undefined || !ts.isStringLiteralLike(first)) {
          dynamic = true;
          return;
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  return dynamic;
}

function extractCodeSpecifiers(
  fileName: string,
  source: string,
): { specifiers: string[]; opaque: boolean } {
  const info = ts.preProcessFile(source, true, true);
  const specifiers = [
    ...info.importedFiles.map(({ fileName: name }) => name),
    ...info.referencedFiles.map(({ fileName: name }) => name),
  ];
  return {
    specifiers,
    opaque: hasDynamicNonLiteralImport(fileName, source),
  };
}

function extractAstroSpecifiers(
  fileName: string,
  source: string,
): { specifiers: string[]; opaque: boolean } {
  const blocks: string[] = [];
  const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(source);
  if (frontmatter?.[1] !== undefined) blocks.push(frontmatter[1]);
  for (const match of source.matchAll(astroScriptBlock)) {
    if (match[1] !== undefined && match[1].trim() !== "") blocks.push(match[1]);
  }
  const specifiers: string[] = [];
  let opaque = false;
  for (const block of blocks) {
    const extracted = extractCodeSpecifiers(fileName, block);
    specifiers.push(...extracted.specifiers);
    if (extracted.opaque) opaque = true;
  }
  return { specifiers, opaque };
}

function extractMdxSpecifiers(
  fileName: string,
  source: string,
): { specifiers: string[]; opaque: boolean } {
  const body = source.replace(/^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/, "");
  const importLines: string[] = [];
  let inFence = false;
  for (const line of body.split(/\r?\n/)) {
    if (/^\s*```/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (!inFence && /^\s*(?:import|export)\b/.test(line)) {
      importLines.push(line);
    }
  }
  if (importLines.length === 0) return { specifiers: [], opaque: false };
  return extractCodeSpecifiers(fileName, importLines.join("\n"));
}

function extractCssSpecifiers(source: string): { specifiers: string[]; opaque: boolean } {
  const specifiers: string[] = [];
  for (const match of source.matchAll(cssImportPattern)) {
    const target = match[1];
    if (target !== undefined && (target.startsWith("./") || target.startsWith("../"))) {
      specifiers.push(target);
    }
  }
  return { specifiers, opaque: false };
}

export function buildImportGraph(root: string, repoFiles: readonly string[]): ImportGraph {
  const repoSet = new Set(repoFiles);
  const designSystemExports = readDesignSystemExports(root);
  const usesTsconfigPaths = hasTsconfigPaths(root);
  const directCache = new Map<string, DirectEdges>();
  const transitiveCache = new Map<string, ModuleDependencies>();

  function resolveCandidate(candidate: string): string | undefined {
    const normalized = posix.normalize(candidate);
    if (repoSet.has(normalized)) return normalized;
    for (const [jsExt, tsExts] of jsToTsMap) {
      if (normalized.endsWith(jsExt)) {
        const stem = normalized.slice(0, -jsExt.length);
        for (const tsExt of tsExts) {
          if (repoSet.has(`${stem}${tsExt}`)) return `${stem}${tsExt}`;
        }
      }
    }
    for (const ext of extensionFallbacks) {
      if (repoSet.has(`${normalized}${ext}`)) return `${normalized}${ext}`;
    }
    for (const indexSuffix of indexFallbacks) {
      if (repoSet.has(`${normalized}${indexSuffix}`)) return `${normalized}${indexSuffix}`;
    }
    return undefined;
  }

  function directEdges(file: string): DirectEdges {
    const cached = directCache.get(file);
    if (cached !== undefined) return cached;

    let source: string;
    try {
      source = readFileSync(join(root, file), "utf8");
    } catch {
      const missing: DirectEdges = { files: [], unresolved: true, dynamicImport: false };
      directCache.set(file, missing);
      return missing;
    }

    let extracted: { specifiers: string[]; opaque: boolean };
    if (codeExtensions.test(file)) {
      extracted = extractCodeSpecifiers(file, source);
    } else if (file.endsWith(".astro")) {
      extracted = extractAstroSpecifiers(file, source);
    } else if (file.endsWith(".mdx")) {
      extracted = extractMdxSpecifiers(file, source);
    } else if (file.endsWith(".css")) {
      extracted = extractCssSpecifiers(source);
    } else {
      const leaf: DirectEdges = { files: [], unresolved: false, dynamicImport: false };
      directCache.set(file, leaf);
      return leaf;
    }

    const targets = new Set<string>();
    let unresolved = false;
    const dynamicImport = extracted.opaque;
    for (const rawSpecifier of extracted.specifiers) {
      const specifier = rawSpecifier.replace(/\?.*$/, "");
      if (specifier.startsWith("./") || specifier.startsWith("../")) {
        const resolved = resolveCandidate(posix.join(posix.dirname(file), specifier));
        if (resolved === undefined) unresolved = true;
        else targets.add(resolved);
      } else if (
        specifier === "@artifactory/design-system" ||
        specifier.startsWith("@artifactory/design-system/")
      ) {
        if (designSystemExports === null) {
          unresolved = true;
          continue;
        }
        const subpath =
          specifier === "@artifactory/design-system"
            ? "."
            : `.${specifier.slice("@artifactory/design-system".length)}`;
        const mapped = designSystemExports.get(subpath);
        if (mapped === undefined || mapped.length === 0) {
          unresolved = true;
          continue;
        }
        for (const target of mapped) {
          const resolved = resolveCandidate(posix.join("design-system", target));
          if (resolved === undefined) unresolved = true;
          else targets.add(resolved);
        }
      } else if (usesTsconfigPaths) {
        unresolved = true;
      }
    }

    const result: DirectEdges = { files: [...targets].sort(), unresolved, dynamicImport };
    directCache.set(file, result);
    return result;
  }

  function transitive(entry: string): ModuleDependencies {
    const cached = transitiveCache.get(entry);
    if (cached !== undefined) return cached;

    const visited = new Set<string>([entry]);
    const queue = [entry];
    let unresolved = false;
    let dynamicImport = false;
    while (queue.length > 0) {
      const current = queue.shift();
      if (current === undefined) break;
      const edges = directEdges(current);
      if (edges.unresolved) unresolved = true;
      if (edges.dynamicImport) dynamicImport = true;
      for (const next of edges.files) {
        if (visited.has(next)) continue;
        visited.add(next);
        queue.push(next);
      }
    }
    const result: ModuleDependencies = { files: [...visited].sort(), unresolved, dynamicImport };
    transitiveCache.set(entry, result);
    return result;
  }

  return { transitive };
}
