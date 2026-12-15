import { brokenRule } from "./component-rules.ts";
import { applyReplacements, scanHtml, type Replacement } from "./html-reader.ts";
import { numberList } from "./number-lists.ts";

// Every stepped part of a stepper names the steps it belongs to in `data-in-steps`, and starts on
// step 1. The custom element only compares those lists with the current step.

export function inSteps(steps: number[]): Record<string, string> {
  return { "data-in-steps": steps.join(" "), ...(steps.includes(1) ? {} : { "data-off": "" }) };
}

function inStepsText(steps: number[]): string {
  return Object.entries(inSteps(steps))
    .map(([name, value]) => ` ${name}="${value}"`)
    .join("");
}

function listed(list: string, first: number, last: number, context: string): number[] {
  const parsed = numberList(list, first, last);
  if ("refused" in parsed) throw brokenRule("Stepper", `${context} "${list}" ${parsed.refused}`);
  return parsed.numbers;
}

const dataStep = /\bdata-step=(?:"([^"]*)"|'([^']*)')/g;

function withSteps(svg: string, count: number, mark: (steps: number[]) => string): string {
  return svg.replace(
    dataStep,
    (attribute, double: string | undefined, single: string | undefined) =>
      attribute + mark(listed(double ?? single ?? "", 1, count, "data-step")),
  );
}

const idAttribute = /\sid=(?:"([^"]*)"|'([^']*)')/g;
const urlReference = /url\(\s*(['"]?)#([^'")\s]+)\1\s*\)/g;
const hrefReference = /(\s(?:xlink:)?href=)(["'])#([^"']*)\2/g;

// The page's content hash is taken from its HTML, so a copy's ids are named after its step alone.
function printedStep(svg: string, count: number, step: number): string {
  const own = new Set([...svg.matchAll(idAttribute)].map(([, double, single]) => double ?? single));
  const renamed = (id: string) => `${id}-step-${String(step)}`;
  return withSteps(svg, count, (steps) => (steps.includes(step) ? "" : " data-off"))
    .replace(
      idAttribute,
      (_, double: string | undefined, single: string | undefined) =>
        ` id="${renamed(double ?? single ?? "")}"`,
    )
    .replace(urlReference, (reference, _quote: string, id: string) =>
      own.has(id) ? `url(#${renamed(id)})` : reference,
    )
    .replace(hrefReference, (reference, name: string, quote: string, id: string) =>
      own.has(id) ? `${name}${quote}#${renamed(id)}${quote}` : reference,
    );
}

// A drawing whose parts all reach its last step prints once, at that step, which shows them all.
// One with a part that leaves prints every step, each a copy of the drawing.
export function steppedFigure(svg: string): {
  svg: string;
  count: number;
  printedSteps: string[] | undefined;
} {
  const lists = [...svg.matchAll(dataStep)].map(([, double, single]) => double ?? single ?? "");
  const count = Math.max(0, ...lists.flatMap((list) => [...list.matchAll(/\d+/g)].map(Number)));
  const leaves = lists.some((list) => !listed(list, 1, count, "data-step").includes(count));
  return {
    svg: withSteps(svg, count, inStepsText),
    count,
    printedSteps: leaves
      ? Array.from({ length: count }, (_, index) => printedStep(svg, count, index + 1))
      : undefined,
  };
}

// Each block keeps the marks its fence's `{…}` gave it, which `rich-content.css` already greys.
export function steppedBlocks(html: string): string[] {
  const blocks: string[] = [];
  let openPre: { start: number; depth: number } | undefined;
  for (const token of scanHtml(html)) {
    if (openPre !== undefined) {
      if (token.kind === "close" && token.name === "pre" && token.depth === openPre.depth) {
        blocks.push(html.slice(openPre.start, token.end + 1));
        openPre = undefined;
      }
      continue;
    }
    if (token.kind === "open" && token.name === "pre" && !token.selfClosing) {
      openPre = { start: token.start, depth: token.depth };
    }
  }
  if (blocks.length < 2)
    throw brokenRule(
      "Stepper",
      `it has ${String(blocks.length)} code block${blocks.length === 1 ? "" : "s"} and none of \`diagram\`, \`figure\` or \`lines\`: give it one fenced code block per step, at least two, or \`lines\` to step through one block`,
    );
  return blocks;
}

// The block marks lines as `rich-content.css` greys them, with its lines outside the step `data-off`.
export function steppedCode(
  html: string,
  lines: string[],
): { html: string; linesOfStep: number[][] } {
  const preTags: { start: number; marked: boolean }[] = [];
  const shown: { insertAt: number; line: number }[] = [];
  for (const token of scanHtml(html)) {
    if (token.kind !== "open") continue;
    if (token.name === "pre") {
      preTags.push({ start: token.start, marked: token.attributes.has("data-marks") });
    } else if (token.name === "span") {
      const classes = token.attributes.get("class")?.trim().split(/\s+/) ?? [];
      const line = token.attributes.get("data-line");
      if (classes.includes("line") && line !== undefined && /^\d+$/.test(line)) {
        shown.push({ insertAt: token.insertAt, line: Number(line) });
      }
    }
  }
  const blocks = preTags.length;
  if (blocks > 1)
    throw brokenRule(
      "Stepper",
      `\`lines\` steps through one code block, but it has ${String(blocks)}: keep one block, or take \`lines\` off to show one code block per step`,
    );
  const [pre] = preTags;
  if (pre === undefined)
    throw brokenRule("Stepper", "put exactly one fenced code block inside `<Stepper lines>`");
  if (pre.marked)
    throw brokenRule(
      "Stepper",
      "its code block marks lines with `{…}`, but a one-block Stepper marks them itself, step by step, with `lines`: take `{…}` off the fence",
    );
  const linesOfStep = lines.map((list) =>
    listed(list, shown[0]?.line ?? 1, shown.at(-1)?.line ?? 0, "lines"),
  );
  const edits: Replacement[] = [
    { start: pre.start + 4, end: pre.start + 4, text: " data-marks" },
    ...shown.map(({ insertAt, line }) => {
      const steps = linesOfStep.flatMap((stepLines, index) =>
        stepLines.includes(line) ? [index + 1] : [],
      );
      return { start: insertAt, end: insertAt, text: inStepsText(steps) };
    }),
  ];
  return {
    html: applyReplacements(html, edits),
    linesOfStep,
  };
}

export function lineRuns(lines: readonly number[]): { from: number; to: number }[] {
  const runs: { from: number; to: number }[] = [];
  for (const line of [...new Set(lines)].sort((a, b) => a - b)) {
    const last = runs.at(-1);
    if (last?.to === line - 1) last.to = line;
    else runs.push({ from: line, to: line });
  }
  return runs;
}

export function printedLines(
  lines: readonly number[],
  words: { line: string; lines: string },
): string {
  const runs = lineRuns(lines).map(({ from, to }) =>
    from === to ? String(from) : `${String(from)}–${String(to)}`,
  );
  return `${lines.length === 1 ? words.line : words.lines} ${runs.join(", ")}`;
}
