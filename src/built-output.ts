import { readdir, readFile, rm } from "node:fs/promises";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import type { AstroIntegration } from "astro";
import {
  componentsOnPage,
  renderBrokenRulesAsMarkers,
  type ComponentOnPage,
} from "@artifactory/design-system/component-rules";
import { scanHtml, type HtmlToken } from "@artifactory/design-system/html-reader";
import { placedQuestionsInBlock, questionsInBlock } from "@artifactory/design-system/question-html";
import type { PlacedQuestion } from "@artifactory/design-system/question-markers";
import type { Question } from "@artifactory/design-system/scoring";
import { pageStatements } from "@artifactory/design-system/statements";
import { readArtifacts, readEntry, type ArtifactSource } from "./artifacts.ts";
import { buildFailures, keepFailuresToThisCommand, startBuild } from "./build-failures.ts";
import { buildIdFile, stampBuildId } from "./build-id.ts";
import { componentRuleFailures } from "./component-rule-failures.ts";
import {
  firstPaintFailures,
  holdFirstPaintForScripts,
  planFirstPaint,
  type PlannedFirstPaint,
} from "./first-paint.ts";
import { linkFailures } from "./internal-links.ts";
import { stampLibraryQuestions } from "./library-questions.ts";
import { cutMathFont } from "./math-font.ts";
import { manifestFile, questionIdFailures, writeQuestionManifest } from "./question-manifest.ts";
import { publicPathsFile, writePublicPaths } from "./public-paths.ts";
import { writeRedirects } from "./redirects.ts";
import { statementFailures } from "./statement-failures.ts";

export interface BuiltPage {
  file: string;
  html: string;
  tags: ReadonlyMap<string, string>[];
  components: ComponentOnPage[];
}

export interface BuiltArtifact {
  slug: string;
  entry: string;
  source: ArtifactSource;
  formerSlugs: string[];
  page: BuiltPage;
  artifactId: string;
  contentHash: string;
  questions: Question[];
  placedQuestions: PlacedQuestion[];
  statements: ReturnType<typeof pageStatements>;
  firstPaint: PlannedFirstPaint;
}

export interface BuiltSite {
  pages: BuiltPage[];
  files: Set<string>;
  artifacts: BuiltArtifact[];
}

// The built site is checked when it's generated, before any integration's `astro:build:done` can
// stop the build, so every failure is reported whatever order the integrations run in.
export function builtOutput(): AstroIntegration {
  let root = "";
  let generatedSite: BuiltSite | undefined;
  return {
    name: "built-output",
    hooks: {
      "astro:config:setup": async ({ config, command }) => {
        root = fileURLToPath(config.root);
        generatedSite = undefined;
        // `astro dev`, `astro check` and `astro sync` run this hook too, and replace nothing the
        // Worker reads.
        if (command !== "build") {
          keepFailuresToThisCommand();
          return;
        }
        startBuild(root);
        renderBrokenRulesAsMarkers();
        await rm(join(root, manifestFile), { force: true });
        await rm(join(root, publicPathsFile), { force: true });
        await rm(join(root, buildIdFile), { force: true });
      },
      "astro:build:generated": async ({ dir, logger }) => {
        const { report } = buildFailures(logger);
        const site = await readBuiltSite(root, fileURLToPath(dir));
        generatedSite = site;
        const { failures, checked } = componentRuleFailures(site);
        for (const failure of failures) report(failure);
        for (const failure of checked.flatMap(questionIdFailures)) report(failure);
        for (const failure of checked.flatMap(statementFailures)) report(failure);
        for (const failure of linkFailures(site, checked)) report(failure);
        for (const failure of firstPaintFailures(checked)) report(failure);
      },
      // The build ID is stamped last, so the Worker never sees one without its question manifest.
      "astro:build:done": async ({ dir, logger }) => {
        const { report, whenClean, stopIfAny } = buildFailures(logger);
        const outDir = fileURLToPath(dir);
        const cached = generatedSite;
        generatedSite = undefined;
        await whenClean(async () => {
          const site = cached ?? (await readBuiltSite(root, outDir));
          const { pages, artifacts } = site;
          const failures = await holdFirstPaintForScripts(outDir, artifacts);
          for (const failure of failures) report(failure);
          if (failures.length > 0) return;
          await Promise.all([
            writeQuestionManifest(root, artifacts),
            readArtifacts(root).then(({ artifacts: all }) => writePublicPaths(root, all)),
            writeRedirects(outDir, artifacts),
          ]);
          await stampLibraryQuestions(outDir, site);
          await cutMathFont(outDir, pages);
          await stampBuildId(root, outDir, pages);
        });
        stopIfAny("in the build");
      },
    },
  };
}

async function readBuiltSite(root: string, outDir: string): Promise<BuiltSite> {
  const files = (await readdir(outDir, { recursive: true, withFileTypes: true }))
    .filter((item) => item.isFile())
    .map((item) => relative(outDir, join(item.parentPath, item.name)))
    .sort();
  const pages: BuiltPage[] = [];
  const artifacts: BuiltArtifact[] = [];
  for (const file of files) {
    if (!file.endsWith(".html")) continue;
    const html = await readFile(join(outDir, file), "utf8");
    const tokens = [...scanHtml(html)];
    const page: BuiltPage = {
      file,
      html,
      tags: tagsFrom(tokens),
      components: componentsOnPage(tokens),
    };
    pages.push(page);
    const artifact = await artifactOnPage(root, page, tokens);
    if (artifact !== undefined) artifacts.push(artifact);
  }
  return { pages, files: new Set(files), artifacts };
}

async function artifactOnPage(
  root: string,
  page: BuiltPage,
  tokens: readonly HtmlToken[],
): Promise<BuiltArtifact | undefined> {
  const documentElement = page.tags.find((tag) => tag.has("data-artifact-id"));
  const artifactId = documentElement?.get("data-artifact-id");
  const contentHash = documentElement?.get("data-content-hash");
  if (artifactId === undefined || contentHash === undefined) return undefined;
  const slug = dirname(page.file);
  const { file: entry, source, formerSlugs } = await readEntry(root, slug);
  return {
    slug,
    entry,
    source,
    formerSlugs,
    page,
    artifactId,
    contentHash,
    questions: questionsInBlock(tokens),
    placedQuestions: placedQuestionsInBlock(tokens),
    statements: pageStatements(tokens),
    firstPaint: planFirstPaint(page.html, tokens),
  };
}

function tagsFrom(tokens: readonly HtmlToken[]): ReadonlyMap<string, string>[] {
  const tags: ReadonlyMap<string, string>[] = [];
  for (const token of tokens) {
    if (token.kind === "open" || token.kind === "raw") tags.push(token.attributes);
  }
  return tags;
}
