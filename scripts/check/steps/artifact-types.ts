import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { getAstroLanguagePlugin } from "@astrojs/language-server/dist/core/index.js";
import { createMdxLanguagePlugin } from "@mdx-js/language-service";
import { createTypeScriptInferredChecker } from "@volar/kit";
import remarkMath from "remark-math";
import typescript from "typescript";
import { create as createTypeScriptServices } from "volar-service-typescript";
import type { Failure } from "../../../src/check-failure.ts";
import {
  buildImportGraph,
  hashRepoFiles,
  isAmbientOrScript,
  listGeneratedTypes,
  listRepoFiles,
  tsconfigFilesIn,
} from "../import-graph.ts";
import type { Step } from "../step.ts";
import { isCode } from "../unchanged-inputs.ts";

// LSP's DiagnosticSeverity: 1 is an error, 2 a warning, 3 and 4 information and hints.
const warningSeverity = 2;

interface ArtifactTypesAnalysis {
  readonly entries: string[];
  readonly parsed: typescript.ParsedCommandLine | null;
  readonly ambientFiles: string[];
  readonly inputHash: string;
}

function listArtifactEntries(root: string): string[] {
  const dir = join(root, "artifacts");
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((item) => item.isDirectory())
    .map(({ name }) => `artifacts/${name}/index.mdx`)
    .filter((entry) => existsSync(join(root, entry)))
    .sort();
}

function analyzeArtifactTypes(root: string): ArtifactTypesAnalysis {
  const entries = listArtifactEntries(root);
  const repoFiles = listRepoFiles(root);
  const generatedTypes = listGeneratedTypes(root);
  const fallbackHash = () =>
    hashRepoFiles(
      root,
      [
        "pnpm-lock.yaml",
        ...repoFiles.filter((file) => file.startsWith("artifacts/") || isCode(file)),
        ...generatedTypes,
      ],
      [process.version, "artifact-types-v2", "fallback"],
    );

  if (entries.length === 0) {
    return {
      entries,
      parsed: null,
      ambientFiles: [],
      inputHash: hashRepoFiles(
        root,
        ["pnpm-lock.yaml", ...repoFiles.filter((file) => file.startsWith("artifacts/"))],
        [process.version, "artifact-types-v2", "empty"],
      ),
    };
  }

  const tsconfigPath = join(root, "tsconfig.json");
  const configFile = typescript.readConfigFile(tsconfigPath, (path) =>
    typescript.sys.readFile(path),
  );
  if (configFile.error !== undefined) {
    return { entries, parsed: null, ambientFiles: [], inputHash: fallbackHash() };
  }
  const parsed = typescript.parseJsonConfigFileContent(
    configFile.config,
    typescript.sys,
    root,
    undefined,
    tsconfigPath,
  );
  if (parsed.errors.length > 0) {
    return { entries, parsed, ambientFiles: [], inputHash: fallbackHash() };
  }

  const graphFiles = [...repoFiles, ...generatedTypes];
  const graph = buildImportGraph(root, graphFiles);
  const graphSet = new Set(graphFiles);
  const ambientFiles: string[] = [];
  const inputFiles = new Set<string>([
    "pnpm-lock.yaml",
    "package.json",
    "design-system/package.json",
    ...tsconfigFilesIn(repoFiles),
    ...generatedTypes,
    ...repoFiles.filter((file) => file.startsWith("artifacts/")),
  ]);
  let needsFallback = false;

  for (const generated of generatedTypes) {
    const deps = graph.transitive(generated);
    if (deps.unresolved) needsFallback = true;
    for (const dep of deps.files) {
      if (isCode(dep) || dep.endsWith(".mdx")) inputFiles.add(dep);
    }
  }

  for (const absoluteFile of parsed.fileNames) {
    const rel = relative(root, absoluteFile).replaceAll("\\", "/");
    if (rel.startsWith("..")) {
      needsFallback = true;
      continue;
    }
    if (rel.startsWith(".astro/")) {
      ambientFiles.push(absoluteFile);
      inputFiles.add(rel);
      if (graphSet.has(rel)) {
        const deps = graph.transitive(rel);
        if (deps.unresolved) needsFallback = true;
        for (const dep of deps.files) {
          if (isCode(dep) || dep.endsWith(".mdx")) inputFiles.add(dep);
        }
      } else {
        needsFallback = true;
      }
      continue;
    }
    let text: string | null = null;
    try {
      text = readFileSync(absoluteFile, "utf8");
    } catch {
      needsFallback = true;
    }
    if (text === null || isAmbientOrScript(rel, text)) {
      ambientFiles.push(absoluteFile);
      inputFiles.add(rel);
      if (graphSet.has(rel)) {
        const deps = graph.transitive(rel);
        if (deps.unresolved) needsFallback = true;
        for (const dep of deps.files) {
          if (isCode(dep) || dep.endsWith(".mdx")) inputFiles.add(dep);
        }
      }
    }
  }

  for (const entry of entries) {
    if (!graphSet.has(entry)) {
      needsFallback = true;
      continue;
    }
    const deps = graph.transitive(entry);
    if (deps.unresolved) needsFallback = true;
    for (const dep of deps.files) {
      if (isCode(dep) || dep.endsWith(".mdx")) inputFiles.add(dep);
    }
  }

  return {
    entries,
    parsed,
    ambientFiles,
    inputHash: needsFallback
      ? fallbackHash()
      : hashRepoFiles(root, [...inputFiles], [process.version, "artifact-types-v2"]),
  };
}

// `astro check` skips MDX, so this type-checks artifact entries the way the MDX editor extension
// does. remark-math keeps the braces in `$…$` from reading as JavaScript expressions.
export const artifactTypes: Step = {
  name: "artifact types",
  inputs: (root) => analyzeArtifactTypes(root).inputHash,
  async run(root) {
    const { entries, parsed, ambientFiles } = analyzeArtifactTypes(root);
    if (entries.length === 0) return [];
    const rootFiles = [...new Set([...ambientFiles, ...entries.map((entry) => join(root, entry))])];
    // Load only artifact MDX entries and ambient/script declarations as root files; TypeScript
    // still resolves every component and module the entries import under tsconfig.json's
    // compilerOptions.
    const checker = createTypeScriptInferredChecker(
      [getAstroLanguagePlugin(), createMdxLanguagePlugin([remarkMath], undefined, true, "astro")],
      createTypeScriptServices(typescript),
      () => rootFiles,
      parsed?.options,
    );
    const failures: Failure[] = [];
    for (const entry of entries) {
      const diagnostics = await checker.check(join(root, entry));
      for (const { severity, range, code, message } of diagnostics) {
        if (severity !== undefined && severity > warningSeverity) continue;
        failures.push({
          file: entry,
          line: range.start.line + 1,
          column: range.start.character + 1,
          ruleId: `TS${String(code)}`,
          message: mostSpecificLine(typeof message === "string" ? message : message.value),
          skillSection: "Components",
        });
      }
    }
    return failures;
  },
};

// TypeScript explains an error from the outside in, so its last line names the actual problem,
// such as the missing prop.
function mostSpecificLine(message: string): string {
  return message.trim().split("\n").at(-1)?.trim() ?? message;
}
