import { applyReplacements, scanHtml, type Replacement } from "./html-reader.ts";
import { plainText } from "./plain-text.ts";
import { questionOnTag } from "./question-html.ts";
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
  let current: Section = { heading: undefined, questions: [] };
  const sections: Section[] = [current];
  let openHeading: { slug: string; innerStart: number; depth: number } | undefined;
  let questionNumber = 0;

  for (const token of scanHtml(content)) {
    if (openHeading !== undefined) {
      if (token.kind === "close" && token.name === "h2" && token.depth === openHeading.depth) {
        const html = stripLinks(content.slice(openHeading.innerStart, token.start));
        current = {
          heading: {
            slug: openHeading.slug,
            html,
            mathText: hasMath(html) ? plainText(html) : undefined,
          },
          questions: [],
        };
        sections.push(current);
        openHeading = undefined;
      }
      continue;
    }
    if (token.kind === "open" && token.name === "h2" && !token.selfClosing) {
      const slug = token.attributes.get("id");
      if (slug !== undefined && listed.has(slug)) {
        openHeading = { slug, innerStart: token.end + 1, depth: token.depth };
        continue;
      }
    }
    const question = questionOnTag(token);
    if (question !== undefined) {
      questionNumber += 1;
      current.questions.push({ ...question, number: questionNumber });
    }
  }

  return sections.filter(({ heading, questions }) => heading !== undefined || questions.length > 0);
}
