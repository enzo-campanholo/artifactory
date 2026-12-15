import type { Question } from "./scoring.ts";

export type NumberedQuestion = Question & { number: number };

export function questionAnchor(questionId: string): string {
  return `q-${questionId}`;
}

export function questionAttributes({ id, kind, key }: Question) {
  return {
    id: questionAnchor(id),
    "data-question-id": id,
    "data-question-kind": kind,
    "data-question-key": key === undefined ? undefined : JSON.stringify(key),
  };
}

export function numbered(questions: Question[]): NumberedQuestion[] {
  return questions.map((question, index) => ({ ...question, number: index + 1 }));
}

export interface PlacedQuestion {
  id: string;
  number: number;
  section?: string | undefined;
}

type WrittenQuestion = Question & PlacedQuestion;

const blockId = "artifact-questions";

export function questionsBlock(questions: WrittenQuestion[]): string {
  return jsonBlock(
    blockId,
    questions.map(({ id, kind, key, number, section }) => ({ id, kind, key, number, section })),
  );
}

function jsonBlock(id: string, value: unknown): string {
  const json = JSON.stringify(value).replaceAll("<", "\\u003c");
  return `<script type="application/json" id="${id}">${json}</script>`;
}

export function questionsInDocument(): Question[] {
  return parsedBlock(document.getElementById(blockId)?.textContent).map(asQuestion);
}

function parsedBlock(json: string | undefined): WrittenQuestion[] {
  if (json === undefined) throw new Error("The page has no questions block");
  return JSON.parse(json) as WrittenQuestion[];
}

function asQuestion({ id, kind, key }: WrittenQuestion): Question {
  return key === undefined ? { id, kind } : { id, kind, key };
}

export interface LibraryQuestions {
  artifactId: string;
  questions: PlacedQuestion[];
}

const libraryBlockId = "library-questions";

export function libraryQuestionsBlock(artifacts: LibraryQuestions[]): string {
  return jsonBlock(libraryBlockId, artifacts);
}

export function libraryQuestionsInDocument(): LibraryQuestions[] {
  return parsedLibraryBlock(document.getElementById(libraryBlockId)?.textContent);
}

function parsedLibraryBlock(json: string | undefined): LibraryQuestions[] {
  if (json === undefined) throw new Error("The page has no Library questions block");
  return JSON.parse(json) as LibraryQuestions[];
}

export function questionElement(questionId: string): HTMLElement {
  const element = document.getElementById(questionAnchor(questionId));
  if (element === null) throw new Error(`The page has no question ${questionId}`);
  return element;
}
