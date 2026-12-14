import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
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
const scriptCandidateExtensions = /\.(?:[jt]sx?)$/;
const ambientDeclaration = /\bdeclare\s+(?:global|module)\b/;
const tsconfigPattern = /(?:^|\/)tsconfig[^/]*\.json$/;
const ignoredConfigPrefixes = ["dist/", ".astro/", ".claude/", "node_modules/"];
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

export function listRepoFiles(root: string): string[] {
  return execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard", "-z"], {
    cwd: root,
    encoding: "utf8",
    maxBuffer: 32 * 1024 * 1024,
  })
    .split("\0")
    .filter((file) => file !== "")
    .sort();
}

export function listGeneratedTypes(root: string): string[] {
  const astroDir = join(root, ".astro");
  if (!existsSync(astroDir)) return [];
  return readdirSync(astroDir, { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".d.ts"))
    .map((file) => `.astro/${file}`)
    .sort();
}

export function tsconfigFilesIn(repoFiles: readonly string[]): string[] {
  return repoFiles.filter(
    (file) =>
      tsconfigPattern.test(file) &&
      !ignoredConfigPrefixes.some((prefix) => file.startsWith(prefix)),
  );
}

export function hashRepoFiles(
  root: string,
  files: readonly string[],
  prefixParts: readonly string[] = [],
): string {
  const hash = createHash("sha256");
  for (const part of prefixParts) {
    hash.update(part);
    hash.update("\0");
  }
  for (const file of [...new Set(files)].sort()) {
    hash.update(`\0${file}\0`);
    try {
      hash.update(readFileSync(join(root, file)));
    } catch (error) {
      const { code } = error as NodeJS.ErrnoException;
      if (code !== "ENOENT" && code !== "EISDIR") throw error;
      hash.update(code);
    }
  }
  return hash.digest("hex");
}

// TypeScript treats `.d.ts` files, files containing `declare global` / `declare module`, and
// script files (`.ts`/`.tsx`/`.js`/`.jsx` with no top-level `import` or `export`) as contributing
// global declarations to their project.
export function isAmbientOrScript(fileName: string, source: string): boolean {
  if (fileName.endsWith(".d.ts")) return true;
  if (ambientDeclaration.test(source)) return true;
  if (!scriptCandidateExtensions.test(fileName)) return false;
  const sourceFile = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, false);
  for (const statement of sourceFile.statements) {
    if (
      ts.isImportDeclaration(statement) ||
      ts.isImportEqualsDeclaration(statement) ||
      ts.isExportDeclaration(statement) ||
      ts.isExportAssignment(statement)
    ) {
      return false;
    }
    if (
      ts.canHaveModifiers(statement) &&
      ts.getModifiers(statement)?.some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword)
    ) {
      return false;
    }
  }
  return true;
}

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

function hasTsconfigPaths(root: string, repoFiles: readonly string[]): boolean {
  for (const config of tsconfigFilesIn(repoFiles)) {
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

interface ExtractedSpecifiers {
  specifiers: string[];
  unresolved: boolean;
  dynamicImport: boolean;
}

function extractCodeSpecifiers(fileName: string, source: string): ExtractedSpecifiers {
  const info = ts.preProcessFile(source, true, true);
  const specifiers = [
    ...info.importedFiles.map(({ fileName: name }) => name),
    ...info.referencedFiles.map(({ fileName: name }) =>
      name.startsWith("./") || name.startsWith("../") ? name : `./${name}`,
    ),
  ];
  return {
    specifiers,
    unresolved: false,
    dynamicImport: hasDynamicNonLiteralImport(fileName, source),
  };
}

function extractAstroSpecifiers(fileName: string, source: string): ExtractedSpecifiers {
  const blocks: string[] = [];
  const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(source);
  if (frontmatter?.[1] !== undefined) blocks.push(frontmatter[1]);
  for (const match of source.matchAll(astroScriptBlock)) {
    if (match[1] !== undefined && match[1].trim() !== "") blocks.push(match[1]);
  }
  const specifiers: string[] = [];
  let dynamicImport = false;
  for (const block of blocks) {
    const extracted = extractCodeSpecifiers(fileName, block);
    specifiers.push(...extracted.specifiers);
    if (extracted.dynamicImport) dynamicImport = true;
  }
  return { specifiers, unresolved: false, dynamicImport };
}

function isCompleteMdxEsmStatement(block: string): boolean {
  if (/^\s*import\s+["'][^"']+["']\s*;?\s*$/.test(block)) return true;
  if (/\bfrom\s+["'][^"']+["']\s*;?\s*$/.test(block)) {
    let braceDepth = 0;
    for (const ch of block) {
      if (ch === "{") braceDepth += 1;
      else if (ch === "}") braceDepth -= 1;
    }
    return braceDepth === 0;
  }
  if (
    /^\s*export\s+(?:default|const|let|var|function|async\s+function|class|type|interface)\b/.test(
      block,
    )
  ) {
    let braceDepth = 0;
    let parenDepth = 0;
    for (const ch of block) {
      if (ch === "{") braceDepth += 1;
      else if (ch === "}") braceDepth -= 1;
      else if (ch === "(") parenDepth += 1;
      else if (ch === ")") parenDepth -= 1;
    }
    return (
      braceDepth === 0 &&
      parenDepth === 0 &&
      (block.trimEnd().endsWith(";") || block.trimEnd().endsWith("}"))
    );
  }
  return false;
}

function extractMdxSpecifiers(fileName: string, source: string): ExtractedSpecifiers {
  const body = source.replace(/^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/, "");
  const blocks: string[] = [];
  let collecting: string[] | null = null;
  let fenceMarker: string | null = null;
  let unresolved = false;
  let dynamicImport = false;

  for (const line of body.split(/\r?\n/)) {
    const fence = /^\s*(`{3,}|~{3,})/.exec(line)?.[1];
    if (fence !== undefined) {
      if (fenceMarker === null) {
        if (collecting !== null) {
          unresolved = true;
          collecting = null;
        }
        fenceMarker = fence.charAt(0);
      } else if (fence.startsWith(fenceMarker)) {
        fenceMarker = null;
      }
      continue;
    }
    if (fenceMarker !== null) continue;

    if (dynamicCallHint.test(line)) dynamicImport = true;

    if (collecting !== null) {
      if (line.trim() === "") {
        unresolved = true;
        collecting = null;
        continue;
      }
      collecting.push(line);
      const joined = collecting.join("\n");
      if (isCompleteMdxEsmStatement(joined)) {
        blocks.push(joined);
        collecting = null;
      }
      continue;
    }

    if (/^\s*(?:import|export)\b/.test(line)) {
      if (isCompleteMdxEsmStatement(line)) {
        blocks.push(line);
      } else {
        collecting = [line];
      }
    }
  }

  if (collecting !== null) unresolved = true;
  if (blocks.length === 0) return { specifiers: [], unresolved, dynamicImport };
  const extracted = extractCodeSpecifiers(fileName, blocks.join("\n"));
  return {
    specifiers: extracted.specifiers,
    unresolved: unresolved || extracted.unresolved,
    dynamicImport: dynamicImport || extracted.dynamicImport,
  };
}

function extractCssSpecifiers(source: string): ExtractedSpecifiers {
  const specifiers: string[] = [];
  for (const match of source.matchAll(cssImportPattern)) {
    const target = match[1];
    if (target !== undefined && (target.startsWith("./") || target.startsWith("../"))) {
      specifiers.push(target);
    }
  }
  return { specifiers, unresolved: false, dynamicImport: false };
}

export function buildImportGraph(root: string, repoFiles: readonly string[]): ImportGraph {
  const repoSet = new Set(repoFiles);
  const designSystemExports = readDesignSystemExports(root);
  const usesTsconfigPaths = hasTsconfigPaths(root, repoFiles);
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

    let extracted: ExtractedSpecifiers;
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
    let unresolved = extracted.unresolved;
    const dynamicImport = extracted.dynamicImport;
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
