import { readFile, writeFile } from "node:fs/promises";
import { join, posix } from "node:path";
import type { BuiltArtifact, BuiltPage } from "./built-output.ts";
import type { Failure } from "./check-failure.ts";

// An artifact page's first frame paints kept answers, attempt summaries and collapsed notes from
// inline scripts before `#artifact-end`, held by `<link rel="expect" href="#artifact-end"
// blocking="render">` in `<head>` without waiting for external modules. Startup and question
// `<script type="module">` tags move into `<head>` (without `blocking="render"`) with
// `modulepreload` for the shared core chunks (`artifact-core`, `shared-core`) so they always
// download ahead of below-the-fold fonts, while independent interactive component scripts
// (`Stage`, `Stepper`, `Note`) stay in `<body>` with `async`.
const expectLink =
  /<link\b[^>]*\brel="expect"[^>]*\bhref="#artifact-end"[^>]*\bblocking="render"[^>]*>/;
const artifactEnd = /\bid="artifact-end"/;
const blockingScript = /<script\b[^>]*\bblocking="render"[^>]*>/;
const moduleScript =
  /<script\b[^>]*\btype="module"[^>]*\bsrc="(\/_astro\/[^"]+\.js)"[^>]*><\/script>/g;
const asyncComponent = /^\/_astro\/(?:Stage|Stepper|Note|ThemeEye)\.astro_/;
const startupLayoutPrefix = "/_astro/ArtifactLayout.astro_";
const coreChunk = /^\/_astro\/(?:artifact-core|shared-core)\.[^/]+\.js$/;
const staticImport =
  /(?:^|[;}\s])(?:import|export)\s*(?:[^"'`]*?\bfrom\s*)?["'](\.[^"']+\.js)["']/g;

function checkArtifactFirstPaint(html: string): string | undefined {
  const headEnd = html.indexOf("</head>");
  if (headEnd === -1) return "no `</head>` for the artifact page's first-paint hold";
  const head = html.slice(0, headEnd);
  const body = html.slice(headEnd);
  if (!expectLink.test(head)) {
    return 'no `<link rel="expect" href="#artifact-end" blocking="render">` in `<head>`';
  }
  if (!artifactEnd.test(body)) {
    return "no `#artifact-end` after the artifact page's inline kept-state script";
  }
  if (blockingScript.test(html)) {
    return 'a `<script blocking="render">` that blocks first paint on the module network';
  }
  moduleScript.lastIndex = 0;
  if (!moduleScript.test(html)) {
    return 'no `<script type="module">` on the artifact page';
  }
  moduleScript.lastIndex = 0;
  return undefined;
}

function failure(file: string, problem: string): Failure {
  return {
    file,
    line: 1,
    column: 1,
    ruleId: "first-paint",
    message: `${problem}, so the artifact page would either block first paint on scripts or paint before showing kept answers`,
    skillSection: "Platform changes",
  };
}

export function firstPaintFailures(artifacts: BuiltArtifact[]): Failure[] {
  const failures: Failure[] = [];
  for (const { page } of artifacts) {
    const problem = checkArtifactFirstPaint(page.html);
    if (problem !== undefined) failures.push(failure(`dist/${page.file}`, problem));
  }
  return failures;
}

async function corePreloadsFor(
  outDir: string,
  cache: Map<string, string>,
  layoutSrc: string,
): Promise<string> {
  const cached = cache.get(layoutSrc);
  if (cached !== undefined) return cached;
  let source: string;
  try {
    source = await readFile(join(outDir, layoutSrc.slice(1)), "utf8");
  } catch {
    cache.set(layoutSrc, "");
    return "";
  }
  const base = posix.dirname(layoutSrc);
  const preloads: string[] = [];
  for (const [, spec = ""] of source.matchAll(staticImport)) {
    const resolved = posix.normalize(posix.join(base, spec));
    if (coreChunk.test(resolved) && !preloads.includes(resolved)) preloads.push(resolved);
  }
  const links = preloads.map((href) => `<link rel="modulepreload" href="${href}">`).join("");
  cache.set(layoutSrc, links);
  return links;
}

async function scheduleArtifactModules(
  outDir: string,
  cache: Map<string, string>,
  html: string,
): Promise<string> {
  const headEnd = html.indexOf("</head>");
  if (headEnd === -1) return html;
  const afterHead = html.slice(headEnd);
  const startup: string[] = [];
  let layoutSrc: string | undefined;
  const remaining = afterHead.replace(moduleScript, (tag, src: string) => {
    if (asyncComponent.test(src)) {
      return /\basync\b/.test(tag)
        ? tag
        : tag.replace('<script type="module"', '<script type="module" async');
    }
    if (src.startsWith(startupLayoutPrefix)) layoutSrc = src;
    startup.push(
      tag.replace('<script type="module"', '<script type="module" fetchpriority="high"'),
    );
    return "";
  });
  const preloads = layoutSrc === undefined ? "" : await corePreloadsFor(outDir, cache, layoutSrc);
  return html.slice(0, headEnd) + preloads + startup.join("") + remaining;
}

export async function holdFirstPaintForScripts(
  outDir: string,
  pages: BuiltPage[],
  artifacts: BuiltArtifact[],
): Promise<Failure[]> {
  const failures = firstPaintFailures(artifacts);
  if (failures.length > 0) return failures;
  const artifactFiles = new Set(artifacts.map(({ page }) => page.file));
  const preloadCache = new Map<string, string>();
  await Promise.all(
    pages.map(async (page) => {
      if (!artifactFiles.has(page.file)) return;
      const updated = await scheduleArtifactModules(outDir, preloadCache, page.html);
      if (updated === page.html) return;
      page.html = updated;
      await writeFile(join(outDir, page.file), updated);
    }),
  );
  return [];
}
