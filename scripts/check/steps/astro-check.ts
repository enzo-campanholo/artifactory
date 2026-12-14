import { readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { addAstroTypes, getAstroLanguagePlugin } from "@astrojs/language-server/dist/core/index.js";
import { create as createAstroPlugin } from "@astrojs/language-server/dist/plugins/astro.js";
import { create as createAstroTsServices } from "@astrojs/language-server/dist/plugins/typescript/index.js";
import { getAstroInstall } from "@astrojs/language-server/dist/utils.js";
import { createTypeScriptInferredChecker } from "@volar/kit";
import typescript from "typescript";
import type { Failure } from "../../../src/check-failure.ts";
import { platformFailure, type Step } from "../step.ts";
import { isCode } from "../unchanged-inputs.ts";

// LSP's DiagnosticSeverity: 1 is an error, 2 a warning, 3 and 4 information and hints.
const warningSeverity = 2;
const astroOrAmbient = /\.astro|\bdeclare\s+(?:global|module)\b/;
const ambientDeclaration = /\bdeclare\s+(?:global|module)\b/;

function touchesAstroOrAmbient(path: string): boolean {
  try {
    return astroOrAmbient.test(readFileSync(path, "utf8"));
  } catch {
    return true;
  }
}

function hasAmbientDeclaration(path: string): boolean {
  try {
    return ambientDeclaration.test(readFileSync(path, "utf8"));
  } catch {
    return true;
  }
}

function referencesAstro(path: string): boolean {
  if (path.endsWith(".d.ts") || !/\.[cm]?[jt]sx?$/.test(path)) return false;
  try {
    return readFileSync(path, "utf8").includes(".astro");
  } catch {
    return true;
  }
}

// `tsc` already checks every plain TypeScript file in tsconfig.json under strictest settings, so
// running Astro's Volar checker in-process with only `.astro` files, `.astro` importers and
// ambient declarations as root files avoids loading 120+ unrelated `.ts` files while preserving
// identical Astro template and TypeScript diagnostics.
export const astroCheck: Step = {
  name: "astro check",
  reads(file, root) {
    if (file.endsWith(".astro") || file.endsWith(".d.ts")) return true;
    if (!isCode(file)) return false;
    if (
      file.startsWith("worker/") ||
      file.startsWith("tests/worker/") ||
      (file.startsWith("artifacts/") && file.endsWith(".ts"))
    ) {
      return false;
    }
    if (file.startsWith("tests/") || file.startsWith("scripts/")) {
      return touchesAstroOrAmbient(join(root, file));
    }
    return true;
  },
  async run(root) {
    try {
      const astroPlugin = getAstroLanguagePlugin();
      const extraFileExtensions: typescript.FileExtensionInfo[] = [
        { extension: "astro", isMixedContent: true, scriptKind: typescript.ScriptKind.Deferred },
      ];
      const tsconfigPath = join(root, "tsconfig.json");
      const parsed = typescript.parseJsonSourceFileConfigFileContent(
        typescript.readJsonConfigFile(tsconfigPath, (path) => typescript.sys.readFile(path)),
        typescript.sys,
        root,
        undefined,
        tsconfigPath,
        undefined,
        extraFileExtensions,
      );
      const filesToCheck = parsed.fileNames.filter(
        (file) => file.endsWith(".astro") || referencesAstro(file),
      );
      const ambientFiles = parsed.fileNames.filter(
        (file) => file.endsWith(".d.ts") || hasAmbientDeclaration(file),
      );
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
