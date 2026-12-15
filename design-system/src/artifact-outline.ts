import { applyReplacements, scanHtml, type Replacement } from "./html-reader.ts";
import { plainText } from "./plain-text.ts";
import { readQuestions } from "./question-html.ts";
import type { NumberedQuestion } from "./question-markers.ts";

export interface Heading {
  depth: number;
  slug: string;
  text: string;
}

export interface SectionHeading {
  slug: string;
  html: string;
  mathText: string | undefined;
}

export interface Section {
  heading: SectionHeading | undefined;
  questions: NumberedQuestion[];
}

export const sectionsForContents = 3;

function stripLinks(html: string): string {
  const removals: Replacement[] = [];
  for (const token of scanHtml(html)) {
    if ((token.kind === "open" || token.kind === "close") && token.name === "a") {
      removals.push({ start: token.start, end: token.end + 1, text: "" });
    }
  }
  return applyReplacements(html, removals);
}

function hasMath(html: string): boolean {
  for (const token of scanHtml(html)) {
    if (token.kind === "open" && token.name === "math") return true;
  }
  return false;
}

export function firstSectionOffset(content: string): number | undefined {
  for (const token of scanHtml(content)) {
    if (token.kind === "open" && token.name === "h2" && token.attributes.has("id")) {
      return token.start;
    }
  }
  return undefined;
}

export function outline(content: string, headings: Heading[]): Section[] {
  const listed = new Set(headings.filter(({ depth }) => depth === 2).map(({ slug }) => slug));
  const starts: { slug: string; index: number; inner: string }[] = [];
  let openHeading: { slug: string; index: number; innerStart: number; depth: number } | undefined;
  for (const token of scanHtml(content)) {
    if (openHeading !== undefined) {
      if (token.kind === "close" && token.name === "h2" && token.depth === openHeading.depth) {
        starts.push({
          slug: openHeading.slug,
          index: openHeading.index,
          inner: content.slice(openHeading.innerStart, token.start),
        });
        openHeading = undefined;
      }
      continue;
    }
    if (token.kind === "open" && token.name === "h2" && !token.selfClosing) {
      const slug = token.attributes.get("id");
      if (slug !== undefined && listed.has(slug)) {
        openHeading = { slug, index: token.start, innerStart: token.end + 1, depth: token.depth };
      }
    }
  }
  const parts = [
    { heading: undefined, html: content.slice(0, starts[0]?.index) },
    ...starts.map(({ slug, inner, index }, position) => {
      const html = stripLinks(inner);
      return {
        heading: { slug, html, mathText: hasMath(html) ? plainText(html) : undefined },
        html: content.slice(index, starts[position + 1]?.index),
      };
    }),
  ];
  let numberedBefore = 0;
  const sections = parts.map(({ heading, html }) => {
    const questions = readQuestions(html).map((question) => ({
      ...question,
      number: question.number + numberedBefore,
    }));
    numberedBefore += questions.length;
    return { heading, questions };
  });
  return sections.filter(({ heading, questions }) => heading !== undefined || questions.length > 0);
}
