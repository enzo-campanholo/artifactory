import { createHash } from "node:crypto";
import { lstatSync, mkdirSync, realpathSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { applyReplacements, scanHtml } from "@artifactory/design-system/html-reader";
import { HtmlValidate, Parser, type ConfigData, type Message } from "html-validate";
import { readEntry } from "../../../src/artifacts.ts";
import type { Failure } from "../../../src/check-failure.ts";
import { hasBrokenComponent } from "../../../src/component-rule-failures.ts";
import { locate } from "../../../src/source-locator.ts";
import { atomicJson, readJson } from "../../heavy-state.ts";
import type { Step } from "../step.ts";

const config: ConfigData = {
  extends: ["html-validate:recommended", "html-validate:document"],
  rules: {
    // Every script and stylesheet is the site's own, served from the same origin.
    "require-sri": ["error", { target: "crossorigin" }],
    // Shiki colours code with inline styles. Artifacts can't add their own: the artifact checks
    // reject a `style` attribute.
    "no-inline-style": "off",
    // A question's fieldset is named by its prompt through `aria-labelledby`, because a prompt can
    // hold paragraphs, which a legend can't.
    "wcag/h71": "off",
  },
};

const htmlValidate = new HtmlValidate(config);
const htmlValidateVersion = (
  createRequire(import.meta.url)("html-validate/package.json") as { version: string }
).version;
const configDigest = createHash("sha256")
  .update(htmlValidateVersion)
  .update("\0")
  .update(JSON.stringify(config))
  .digest("hex");

const buildIdUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const maxCachedPages = 512;

function htmlOpenTag(html: string) {
  for (const token of scanHtml(html)) {
    if (token.kind === "open" && token.name === "html") return token;
  }
  return undefined;
}

function isArtifactPage(html: string): boolean {
  return htmlOpenTag(html)?.attributes.has("data-artifact-id") === true;
}

function pageDigest(html: string): string {
  // Each astro build stamps a fresh UUID into `data-build-id`; normalize only a valid UUID so
  // malformed attribute values still validate fresh.
  const htmlTag = htmlOpenTag(html);
  const buildId = htmlTag?.attributes.get("data-build-id");
  const normalized =
    htmlTag !== undefined && buildId !== undefined && buildIdUuid.test(buildId)
      ? applyReplacements(html, [
          {
            start: htmlTag.start,
            end: htmlTag.end + 1,
            text: html
              .slice(htmlTag.start, htmlTag.end + 1)
              .replace(buildId, "00000000-0000-0000-0000-000000000000"),
          },
        ])
      : html;
  return createHash("sha256").update(configDigest).update("\0").update(normalized).digest("hex");
}

function cachePath(root: string): string {
  return join(root, "node_modules/.cache/check-passed/html-validate-pages.json");
}

function readPassList(path: string): string[] {
  try {
    const parsed = readJson(path);
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item === "string") : [];
  } catch {
    return [];
  }
}

function readPassedPages(root: string): string[] {
  const local = readPassList(cachePath(root));
  // Fixture repos symlink node_modules/.cache to `<main>/node_modules/.cache/fixture-repos`.
  // Reading the main repo's content-addressed clean page digests avoids re-validating shared
  // catalog pages across fixture runs.
  try {
    const cacheDir = join(root, "node_modules/.cache");
    if (lstatSync(cacheDir).isSymbolicLink()) {
      const parentCache = dirname(realpathSync(cacheDir));
      return [
        ...local,
        ...readPassList(join(parentCache, "check-passed/html-validate-pages.json")),
      ];
    }
  } catch {
    // Missing or unreadable parent cache simply validates fresh.
  }
  return local;
}

function rememberPassedPages(root: string, fresh: string[]): void {
  if (fresh.length === 0) return;
  mkdirSync(join(root, "node_modules/.cache/check-passed"), { recursive: true });
  const existing = readPassList(cachePath(root));
  const freshSet = new Set(fresh);
  const merged = [...fresh, ...existing.filter((hash) => !freshSet.has(hash))].slice(
    0,
    maxCachedPages,
  );
  atomicJson(cachePath(root), merged);
}

export const htmlValidation: Step = {
  name: "html-validate",
  async run(root) {
    const dist = join(root, "dist");
    const pages = (await readdir(dist, { recursive: true }))
      .filter((file) => file.endsWith(".html"))
      .sort();
    const cached = new Set(readPassedPages(root));
    const newlyPassed: string[] = [];
    const failures: Failure[] = [];
    for (const page of pages) {
      const html = await readFile(join(dist, page), "utf8");
      if (hasBrokenComponent(html)) continue;
      const digest = pageDigest(html);
      if (cached.has(digest)) continue;
      const { results } = await htmlValidate.validateString(html, page);
      const messages = results.flatMap((result) => result.messages);
      if (messages.length === 0) {
        cached.add(digest);
        newlyPassed.push(digest);
        continue;
      }
      failures.push(
        ...(isArtifactPage(html)
          ? await artifactFailures(root, page, html, messages)
          : messages.map((message) => platformFailure(page, message))),
      );
    }
    rememberPassedPages(root, newlyPassed);
    return failures;
  },
};

function platformFailure(page: string, { line, column, ruleId, message }: Message): Failure {
  return {
    file: `dist/${page}`,
    line,
    column,
    ruleId: `html-validate/${ruleId}`,
    message,
    skillSection: "Platform changes",
  };
}

async function artifactFailures(
  root: string,
  page: string,
  html: string,
  messages: Message[],
): Promise<Failure[]> {
  const { file, source } = await readEntry(root, dirname(page));
  const config = await htmlValidate.getConfigFor(page);
  const document = new Parser(config).parseHtml({
    data: html,
    filename: page,
    line: 1,
    column: 1,
    offset: 0,
  });
  return messages.map(({ selector, ruleId, message }) => {
    const element = selector === null ? null : document.querySelector(selector);
    const { position } = locate(source, {
      kind: "element",
      text: element?.textContent ?? "",
      attribute: (name) => {
        const value = element?.getAttribute(name)?.value;
        return typeof value === "string" ? value : undefined;
      },
    });
    return {
      file,
      ...position,
      ruleId: `html-validate/${ruleId}`,
      message,
      skillSection: "HTML",
    };
  });
}
