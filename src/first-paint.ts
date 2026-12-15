import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
  applyReplacements,
  scanHtml,
  type Replacement,
} from "@artifactory/design-system/html-reader";
import type { BuiltArtifact, BuiltPage } from "./built-output.ts";
import type { Failure } from "./check-failure.ts";

// An artifact page's first frame shows the answers this device last showed, which its scripts read
// from the device. Astro writes each script where it's declared, in `<body>`, and Chrome paints the
// parsed page before running them, while `blocking="render"` holds the first paint only for a
// script in `<head>`. On a cold cache the first paint waits for the scripts' network.
type Held = { html: string } | { problem: string };

const modulePrefix = '<script type="module"';

function withRenderBlocking(html: string, start: number, tagEnd: number, end: number): string {
  const script = html.slice(start, end + 1);
  if (script.startsWith(modulePrefix)) {
    return `${modulePrefix} blocking="render"${script.slice(modulePrefix.length)}`;
  }
  const insertAt = tagEnd - start;
  return `${script.slice(0, insertAt)} blocking="render"${script.slice(insertAt)}`;
}

function held(html: string): Held {
  const tokens = scanHtml(html);
  const headClose = tokens.find((token) => token.kind === "close" && token.name === "head");
  if (headClose === undefined) {
    return { problem: "no `</head>` to move the artifact page's scripts into" };
  }
  const scripts = tokens.filter(
    (token): token is Extract<(typeof tokens)[number], { kind: "raw" }> =>
      token.kind === "raw" &&
      token.name === "script" &&
      token.start > headClose.end &&
      token.attributes.get("type")?.toLowerCase() === "module",
  );
  if (scripts.length === 0) return { problem: 'no `<script type="module">` after `</head>`' };
  const blocking = scripts.map((script) =>
    script.attributes.has("blocking")
      ? html.slice(script.start, script.end + 1)
      : withRenderBlocking(html, script.start, script.tagEnd, script.end),
  );
  const edits: Replacement[] = [
    { start: headClose.start, end: headClose.start, text: blocking.join("") },
    ...scripts.map((script) => ({ start: script.start, end: script.end + 1, text: "" })),
  ];
  return { html: applyReplacements(html, edits) };
}

function failure(file: string, problem: string): Failure {
  return {
    file,
    line: 1,
    column: 1,
    ruleId: "first-paint",
    message: `${problem}, so the artifact page would paint before showing the answers this device last showed`,
    skillSection: "Platform changes",
  };
}

function holdAll(artifacts: BuiltArtifact[]) {
  const pages: { page: BuiltPage; html: string }[] = [];
  const failures: Failure[] = [];
  for (const { page } of artifacts) {
    const holding = held(page.html);
    if ("problem" in holding) failures.push(failure(`dist/${page.file}`, holding.problem));
    else pages.push({ page, html: holding.html });
  }
  return { pages, failures };
}

export function firstPaintFailures(artifacts: BuiltArtifact[]): Failure[] {
  return holdAll(artifacts).failures;
}

// Checked again as the scripts move, so no artifact page is written painting before them, whatever
// ran before this.
export async function holdFirstPaintForScripts(
  outDir: string,
  artifacts: BuiltArtifact[],
): Promise<Failure[]> {
  const { pages, failures } = holdAll(artifacts);
  if (failures.length > 0) return failures;
  await Promise.all(
    pages.map(({ page, html }) => {
      page.html = html;
      return writeFile(join(outDir, page.file), html);
    }),
  );
  return [];
}
