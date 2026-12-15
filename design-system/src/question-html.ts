import { tokensOf, type HtmlSource, type HtmlToken } from "./html-reader.ts";
import {
  numbered,
  type LibraryQuestions,
  type NumberedQuestion,
  type PlacedQuestion,
} from "./question-markers.ts";
import type { AutoCheckedKind, Json, Question } from "./scoring.ts";

type WrittenQuestion = Question & PlacedQuestion;

const blockId = "artifact-questions";
const libraryBlockId = "library-questions";

function markedQuestion(id: string, kind: string, key: string | undefined): Question {
  if (key === undefined) return { id, kind };
  return { id, kind: kind as AutoCheckedKind, key: JSON.parse(key) as Json };
}

export function questionOnTag(token: HtmlToken): Question | undefined {
  if (token.kind !== "open") return undefined;
  const anchor = token.attributes.get("id");
  const id = token.attributes.get("data-question-id");
  const kind = token.attributes.get("data-question-kind");
  if (anchor?.startsWith("q-") !== true || id === undefined || kind === undefined) return undefined;
  return markedQuestion(id, kind, token.attributes.get("data-question-key"));
}

export function readQuestions(source: HtmlSource): NumberedQuestion[] {
  const questions: Question[] = [];
  for (const token of tokensOf(source)) {
    const question = questionOnTag(token);
    if (question !== undefined) questions.push(question);
  }
  return numbered(questions);
}

function jsonInBlock(id: string, source: HtmlSource): string | undefined {
  for (const token of tokensOf(source)) {
    if (
      token.kind === "raw" &&
      token.name === "script" &&
      token.attributes.get("type") === "application/json" &&
      token.attributes.get("id") === id
    ) {
      return token.content;
    }
  }
  return undefined;
}

function parsedBlock(json: string | undefined): WrittenQuestion[] {
  if (json === undefined) throw new Error("The page has no questions block");
  return JSON.parse(json) as WrittenQuestion[];
}

function asQuestion({ id, kind, key }: WrittenQuestion): Question {
  return key === undefined ? { id, kind } : { id, kind, key };
}

export function questionsInBlock(source: HtmlSource): Question[] {
  return parsedBlock(jsonInBlock(blockId, source)).map(asQuestion);
}

export function placedQuestionsInBlock(source: HtmlSource): PlacedQuestion[] {
  return parsedBlock(jsonInBlock(blockId, source)).map(({ id, number, section }) => ({
    id,
    number,
    section,
  }));
}

export function libraryQuestionsInBlock(source: HtmlSource): LibraryQuestions[] {
  const json = jsonInBlock(libraryBlockId, source);
  if (json === undefined) throw new Error("The page has no Library questions block");
  return JSON.parse(json) as LibraryQuestions[];
}
