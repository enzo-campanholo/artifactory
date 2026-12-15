import { placedQuestionsInBlock } from "@artifactory/design-system/question-html";
import { libraryQuestionsBlock } from "@artifactory/design-system/question-markers";
import type { BuiltSite } from "./built-output.ts";
import { stampPages } from "./stamp-pages.ts";

export async function stampLibraryQuestions(
  outDir: string,
  { pages, artifacts }: BuiltSite,
): Promise<void> {
  const questionsByArtifact = new Map(
    artifacts
      .filter(({ questions }) => questions.length > 0)
      .map(({ artifactId, page }) => [
        artifactId,
        { artifactId, questions: placedQuestionsInBlock(page.html) },
      ]),
  );
  await stampPages(outDir, pages, libraryQuestionsBlock([]), ({ tags }) =>
    libraryQuestionsBlock(
      tags.flatMap((tag) => {
        const artifactId = tag.get("data-artifact-id");
        const entry = artifactId === undefined ? undefined : questionsByArtifact.get(artifactId);
        return entry === undefined ? [] : [entry];
      }),
    ),
  );
}
