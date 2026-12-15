import type { Mark } from "./scoring.ts";

export function toRevisit<Q extends { id: string }>(
  questions: Q[],
  marks: Partial<Record<string, Mark>>,
): Q[] {
  return questions.filter(({ id }) => marks[id] === "wrong");
}
