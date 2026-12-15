import { readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { addAstroTypes, getAstroLanguagePlugin } from "@astrojs/language-server/dist/core/index.js";
import { create as createAstroPlugin } from "@astrojs/language-server/dist/plugins/astro.js";
import { create as createAstroTsServices } from "@astrojs/language-server/dist/plugins/typescript/index.js";
import { getAstroInstall } from "@astrojs/language-server/dist/utils.js";
import { createTypeScriptInferredChecker } from "@volar/kit";
import typescript from "typescript";
import type { Failure } from "../../../src/check-failure.ts";
import {
  buildImportGraph,
  hashRepoFiles,
  isAmbientOrScript,
  listGeneratedTypes,
  listRepoFiles,
  tsconfigFilesIn,
} from "../import-graph.ts";
import { platformFailure, type Step } from "../step.ts";
import { isCode } from "../unchanged-inputs.ts";

// LSP's DiagnosticSeverity: 1 is an error, 2 a warning, 3 and 4 information and hints.
const warningSeverity = 2;
const codeExtension = /\.[cm]?[jt]sx?$/;

interface AstroProgramAnalysis {
  readonly parsed: typescript.ParsedCommandLine | null;
  readonly filesToCheck: string[];
  readonly ambientFiles: string[];
  readonly inputHash: string;
}

function analyzeAstroProgram(root: string): AstroProgramAnalysis {
  const repoFiles = listRepoFiles(root);
  const generatedTypes = listGeneratedTypes(root);
  const fallbackHash = () =>
    hashRepoFiles(
      root,
      ["pnpm-lock.yaml", ...repoFiles.filter((file) => isCode(file)), ...generatedTypes],
      [process.version, "astro-check-v2", "fallback"],
    );

  const extraFileExtensions: typescript.FileExtensionInfo[] = [
    { extension: "astro", isMixedContent: true, scriptKind: typescript.ScriptKind.Deferred },
  ];
  const tsconfigPath = join(root, "tsconfig.json");
  const configFile = typescript.readConfigFile(tsconfigPath, (path) =>
    typescript.sys.readFile(path),
  );
  if (configFile.error !== undefined) {
    return { parsed: null, filesToCheck: [], ambientFiles: [], inputHash: fallbackHash() };
  }
  const parsed = typescript.parseJsonConfigFileContent(
    configFile.config,
    typescript.sys,
    root,
    undefined,
    tsconfigPath,
    undefined,
    extraFileExtensions,
  );
  if (parsed.errors.length > 0) {
    return { parsed, filesToCheck: [], ambientFiles: [], inputHash: fallbackHash() };
  }

  const graphFiles = [...repoFiles, ...generatedTypes];
  const graph = buildImportGraph(root, graphFiles);
  const graphSet = new Set(graphFiles);
  const filesToCheck: string[] = [];
  const ambientFiles: string[] = [];
  const inputFiles = new Set<string>([
    "pnpm-lock.yaml",
    "package.json",
    "design-system/package.json",
    ...tsconfigFilesIn(repoFiles),
    ...generatedTypes,
  ]);
  let needsFallback = false;

  for (const generated of generatedTypes) {
    const deps = graph.transitive(generated);
    if (deps.unresolved) needsFallback = true;
    for (const dep of deps.files) {
      if (isCode(dep)) inputFiles.add(dep);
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
          if (isCode(dep)) inputFiles.add(dep);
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
    const ambient = text === null || isAmbientOrScript(rel, text);
    if (ambient) {
      ambientFiles.push(absoluteFile);
      inputFiles.add(rel);
      if (graphSet.has(rel)) {
        const deps = graph.transitive(rel);
        if (deps.unresolved) needsFallback = true;
        for (const dep of deps.files) {
          if (isCode(dep)) inputFiles.add(dep);
        }
      }
    }

    if (rel.endsWith(".astro")) {
      filesToCheck.push(absoluteFile);
      if (graphSet.has(rel)) {
        const deps = graph.transitive(rel);
        if (deps.unresolved) needsFallback = true;
        for (const dep of deps.files) {
          if (isCode(dep)) inputFiles.add(dep);
        }
      } else {
        needsFallback = true;
      }
    } else if (!rel.endsWith(".d.ts") && codeExtension.test(rel)) {
      if (!graphSet.has(rel)) {
        filesToCheck.push(absoluteFile);
        needsFallback = true;
      } else {
        const deps = graph.transitive(rel);
        // Any TypeScript file whose import graph reaches an `.astro` file (including through
        // `@artifactory/design-system/*` package exports) or has an unresolved static import is
        // checked in Astro's context.
        if (deps.unresolved || deps.files.some((dep) => dep.endsWith(".astro"))) {
          filesToCheck.push(absoluteFile);
          if (deps.unresolved) needsFallback = true;
          for (const dep of deps.files) {
            if (isCode(dep)) inputFiles.add(dep);
          }
        }
      }
    }
  }

  return {
    parsed,
    filesToCheck,
    ambientFiles,
    inputHash: needsFallback
      ? fallbackHash()
      : hashRepoFiles(root, [...inputFiles], [process.version, "astro-check-v2"]),
  };
}

// `tsc` already checks every plain TypeScript file in tsconfig.json under strictest settings, so
// running Astro's Volar checker in-process with `.astro` files, every `.ts` file whose import
// graph reaches `.astro` (resolving package exports), and all ambient/script declarations avoids
// checking 120+ unrelated `.ts` files twice while preserving identical Astro diagnostics.
export const astroCheck: Step = {
  name: "astro check",
  inputs: (root) => analyzeAstroProgram(root).inputHash,
  async run(root) {
    try {
      const { parsed, filesToCheck, ambientFiles } = analyzeAstroProgram(root);
      if (parsed === null || parsed.errors.length > 0) {
        return [
          platformFailure(
            "tsconfig.json",
            "astro-check",
            "failed to parse tsconfig.json for Astro template check",
          ),
        ];
      }
      const astroPlugin = getAstroLanguagePlugin();
      const rootFiles = [...new Set([...ambientFiles, ...filesToCheck])];
      const checker = createTypeScriptInferredChecker(
        [astroPlugin],
        [...createAstroTsServices(typescript), createAstroPlugin()],
        () => rootFiles,
        parsed.options,
        ({ project }) => {
          const tsProject = (
            project as { typescript?: { languageServiceHost: typescript.LanguageServiceHost } }
          ).typescript;
          if (tsProject === undefined) return;
          const astroInstall = getAstroInstall([root]);
          addAstroTypes(
            typeof astroInstall === "string" ? undefined : astroInstall,
            typescript,
            tsProject.languageServiceHost,
          );
        },
      );
      const failures: Failure[] = [];
      for (const absoluteFile of filesToCheck) {
        const diagnostics = await checker.check(absoluteFile);
        const file = relative(root, absoluteFile).replaceAll("\\", "/");
        for (const { severity, range, source, code, message } of diagnostics) {
          if (severity !== undefined && severity > warningSeverity) continue;
          const text = typeof message === "string" ? message : message.value;
          const ruleId =
            source === "ts"
              ? `TS${String(code ?? "")}`
              : `${source ?? "astro"}(${String(code ?? "")})`;
          failures.push(
            platformFailure(
              file,
              ruleId,
              text.split("\n")[0] ?? text,
              range.start.line + 1,
              range.start.character + 1,
            ),
          );
        }
      }
      return failures;
    } catch (error) {
      return [
        platformFailure(
          "tsconfig.json",
          "astro-check",
          error instanceof Error ? error.message : String(error),
        ),
      ];
    }
  },
};
