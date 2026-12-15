import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
  applyReplacements,
  tokensOf,
  type HtmlSource,
  type HtmlToken,
  type Replacement,
} from "@artifactory/design-system/html-reader";
import type { BuiltArtifact, BuiltPage } from "./built-output.ts";
import type { Failure } from "./check-failure.ts";

// An artifact page's first frame shows the answers this device last showed, which its scripts read
// from the device. Astro writes each script where it's declared, in `<body>`, and Chrome paints the
// parsed page before running them, while `blocking="render"` holds the first paint only for a
// script in `<head>`. On a cold cache the first paint waits for the scripts' network.
type Held = { html: string } | { problem: string };

export interface PlannedFirstPaint {
  sourceHtml: string;
  result: Held;
}

const modulePrefix = '<script type="module"';

function withRenderBlocking(html: string, start: number, tagEnd: number, end: number): string {
  const script = html.slice(start, end + 1);
  if (script.startsWith(modulePrefix)) {
    return `${modulePrefix} blocking="render"${script.slice(modulePrefix.length)}`;
  }
  const insertAt = tagEnd - start;
  return `${script.slice(0, insertAt)} blocking="render"${script.slice(insertAt)}`;
}

function held(html: string, source: HtmlSource = html): Held {
  let headClose: Extract<HtmlToken, { kind: "close" }> | undefined;
  const scripts: Extract<HtmlToken, { kind: "raw" }>[] = [];
  for (const token of tokensOf(source)) {
    if (headClose === undefined) {
      if (token.kind === "close" && token.name === "head") headClose = token;
      continue;
    }
    if (
      token.kind === "raw" &&
      token.name === "script" &&
      token.start > headClose.end &&
      token.attributes.get("type")?.toLowerCase() === "module"
    ) {
      scripts.push(token);
    }
  }
  if (headClose === undefined) {
    return { problem: "no `</head>` to move the artifact page's scripts into" };
  }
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

export function planFirstPaint(html: string, tokens: readonly HtmlToken[]): PlannedFirstPaint {
  return { sourceHtml: html, result: held(html, tokens) };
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
  for (const { page, firstPaint } of artifacts) {
    const holding = firstPaint.sourceHtml === page.html ? firstPaint.result : held(page.html);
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
