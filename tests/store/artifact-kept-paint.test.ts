// @vitest-environment happy-dom
import "@artifactory/design-system/artifact-attempt";
import "@artifactory/design-system/attempts-panel";
import "@artifactory/design-system/matching-element";
import "@artifactory/design-system/numeric-question-element";
import "@artifactory/design-system/open-question-element";
import "@artifactory/design-system/single-choice-element";
import paintArtifactFromKeptCopy from "@artifactory/design-system/artifact-kept-paint?raw";
import { startArtifactPage } from "@artifactory/design-system/page-start";
import { questionsInDocument } from "@artifactory/design-system/question-markers";
import type { SavedAttempt } from "@artifactory/design-system/saved-state";
import { memoryTransport } from "@artifactory/design-system/state";
import type { Window as HappyWindow } from "happy-dom";
import { afterEach, expect, test } from "vitest";

const artifactId = "a1b2c3d4";
const contentHash = "hash-1";
const keptKey = `artifactory:artifact-state:${artifactId}`;

function buildDom(viewer?: "owner" | "visitor") {
  document.documentElement.lang = "en";
  document.documentElement.dataset.artifactId = artifactId;
  document.documentElement.dataset.contentHash = contentHash;
  if (viewer === undefined) delete document.documentElement.dataset.viewer;
  else document.documentElement.dataset.viewer = viewer;

  document.body.innerHTML = `
    <artifact-attempt class="artifact-fold-where">
      <p>
        <span data-part="where">5 questions.</span>
        <button type="button" data-action="resume"><span data-part="resume-label">Start with question 1</span></button>
      </p>
      <p data-part="none-wrong">No question to revisit in this attempt.</p>
      <div data-part="wrong" hidden>
        <ol>
          <li data-wrong-for="q-choice" hidden>Q1</li>
          <li data-wrong-for="q-num" hidden>Q2</li>
          <li data-wrong-for="q-open" hidden>Q3</li>
          <li data-wrong-for="q-m1" hidden>Q4</li>
          <li data-wrong-for="q-m2" hidden>Q5</li>
        </ol>
      </div>
      <button type="button" data-action="start-over" disabled>Start over</button>
    </artifact-attempt>
    <artifact-single-choice id="q-q-choice" data-question-id="q-choice" data-question-kind="single-choice" data-question-key="2">
      <form>
        <fieldset>
          <ol>
            <li><label><input type="radio" name="q-choice" value="1"> One</label></li>
            <li><label><input type="radio" name="q-choice" value="2"> Two</label></li>
          </ol>
        </fieldset>
        <p class="question-status"></p>
        <p class="question-recovery" hidden></p>
        <div class="question-explanation" hidden>Because 2.</div>
      </form>
    </artifact-single-choice>
    <artifact-numeric id="q-q-num" data-question-id="q-num" data-question-kind="numeric" data-question-key='{"value":"42"}'>
      <form>
        <fieldset>
          <span class="numeric-question-answer"><input type="text" /><span id="q-q-num--unit" class="numeric-question-unit">m</span></span>
        </fieldset>
        <p class="question-status"></p>
        <p class="question-recovery" hidden></p>
        <div class="question-explanation" hidden>42 m.</div>
      </form>
    </artifact-numeric>
    <artifact-open-question id="q-q-open" data-question-id="q-open" data-question-kind="open">
      <form>
        <fieldset>
          <textarea></textarea>
          <details><summary>Reveal</summary><div class="question-revealed">Model answer</div></details>
        </fieldset>
        <p class="question-status"></p>
        <p class="question-recovery" hidden></p>
      </form>
    </artifact-open-question>
    <artifact-matching id="q-q-m1">
      <form>
        <div data-question-id="q-m1" data-question-kind="single-choice" data-question-key="1">
          <fieldset>
            <label><input type="radio" name="q-m1" value="1"> a</label>
            <label><input type="radio" name="q-m1" value="2"> b</label>
          </fieldset>
          <p class="matching-item-mark"></p>
        </div>
        <div data-question-id="q-m2" data-question-kind="single-choice" data-question-key="2">
          <fieldset>
            <label><input type="radio" name="q-m2" value="1"> a</label>
            <label><input type="radio" name="q-m2" value="2"> b</label>
          </fieldset>
          <p class="matching-item-mark"></p>
        </div>
        <p class="question-status"></p>
        <p class="question-recovery" hidden></p>
        <div class="question-explanation" hidden>Matched.</div>
      </form>
    </artifact-matching>
    <artifact-attempts-panel>
      <p class="attempts-none">No attempts yet.</p>
      <ol class="attempts-list"></ol>
      <button type="button" class="attempts-show-all" hidden>Show all</button>
    </artifact-attempts-panel>
    <script id="artifact-questions" type="application/json">${JSON.stringify([
      { id: "q-choice", kind: "single-choice", key: 2 },
      { id: "q-num", kind: "numeric", key: { value: "42" } },
      { id: "q-open", kind: "open" },
      { id: "q-m1", kind: "single-choice", key: 1 },
      { id: "q-m2", kind: "single-choice", key: 2 },
    ])}</script>
  `;
}

function runPaintScript(deployed: boolean) {
  (window as unknown as HappyWindow).happyDOM.settings.enableJavaScriptEvaluation = true;
  const script = document.createElement("script");
  if (deployed) script.dataset.deployed = "";
  script.textContent = paintArtifactFromKeptCopy;
  document.body.append(script);
}

afterEach(() => {
  document.body.innerHTML = "";
  localStorage.clear();
  delete document.documentElement.dataset.artifactId;
  delete document.documentElement.dataset.contentHash;
  delete document.documentElement.dataset.viewer;
});

const keptAttempts: SavedAttempt[] = [
  {
    id: "att-1",
    startedAt: "2026-10-25T12:00:00.000Z",
    answers: [
      {
        questionId: "q-choice",
        response: 1,
        mark: "wrong",
        answeredAt: "2026-10-25T12:00:01.000Z",
      },
      {
        questionId: "q-num",
        response: "99",
        mark: "wrong",
        answeredAt: "2026-10-25T12:00:02.000Z",
      },
      {
        questionId: "q-open",
        response: "My answer",
        mark: "right",
        answeredAt: "2026-10-25T12:00:03.000Z",
      },
      { questionId: "q-m1", response: 1, mark: "right", answeredAt: "2026-10-25T12:00:04.000Z" },
    ],
  },
];

test("paints nothing for a visitor or an undeployed build even if kept state exists", () => {
  localStorage.setItem(keptKey, JSON.stringify(keptAttempts));
  buildDom("visitor");
  runPaintScript(true);
  expect(document.querySelector<HTMLElement>("artifact-single-choice")?.dataset.status).toBe(
    undefined,
  );

  buildDom("owner");
  runPaintScript(false);
  expect(document.querySelector<HTMLElement>("artifact-single-choice")?.dataset.status).toBe(
    undefined,
  );
});

test("paints kept answers, right-answer lines, attempt summary and history before modules hydrate, and hydration agrees", async () => {
  localStorage.setItem(keptKey, JSON.stringify(keptAttempts));
  buildDom("owner");
  runPaintScript(true);

  const must = (selector: string): HTMLElement => {
    const found = document.querySelector<HTMLElement>(selector);
    if (found === null) throw new Error(`missing ${selector}`);
    return found;
  };
  const choice = must("artifact-single-choice");
  const numeric = must("artifact-numeric");
  const open = must("artifact-open-question");
  const matching = must("artifact-matching");
  const attempt = must("artifact-attempt");
  const panel = must("artifact-attempts-panel");

  expect(choice.dataset.status).toBe("saved");
  expect(choice.dataset.mark).toBe("wrong");
  expect(choice.querySelector(".question-status")?.getAttribute("aria-live")).toBe("off");
  expect(choice.querySelector(".question-status")?.textContent).toBe("Wrong");
  expect(choice.querySelector("[data-right-answer] input")?.getAttribute("value")).toBe("2");
  expect(choice.querySelector<HTMLElement>(".question-explanation")?.hidden).toBe(false);

  expect(numeric.dataset.status).toBe("saved");
  expect(numeric.querySelector("input")?.value).toBe("99");
  expect(numeric.querySelector(".numeric-question-right-answer-value")?.textContent).toBe("42 m");

  expect(open.dataset.status).toBe("saved");
  expect(open.querySelector("textarea")?.value).toBe("My answer");
  expect(open.querySelector("textarea")?.readOnly).toBe(true);
  expect(open.querySelector("details")?.open).toBe(true);
  expect(open.querySelector(".question-status")?.textContent).toBe("I got it right");

  expect(matching.dataset.status).toBeUndefined();
  expect(matching.querySelector('[data-question-id="q-m1"] .matching-item-mark')?.textContent).toBe(
    "Question 4: Right",
  );

  expect(attempt.querySelector("[data-part=where]")?.textContent).toBe(
    "You stopped at question 5.",
  );
  expect(attempt.querySelector("[data-part=resume-label]")?.textContent).toBe("Go to question 5");
  expect(attempt.querySelector<HTMLButtonElement>("[data-action=start-over]")?.disabled).toBe(
    false,
  );
  expect(attempt.querySelector<HTMLElement>('[data-wrong-for="q-choice"]')?.hidden).toBe(false);
  expect(attempt.querySelector<HTMLElement>('[data-wrong-for="q-open"]')?.hidden).toBe(true);

  expect(panel.querySelector<HTMLElement>(".attempts-none")?.hidden).toBe(true);
  expect(panel.querySelectorAll(".attempts-list > li")).toHaveLength(1);

  const preHydratedChoiceStatus = choice.querySelector(".question-status")?.textContent;
  const preHydratedWhere = attempt.querySelector("[data-part=where]")?.textContent;
  const preHydratedNumericRight = numeric.querySelector(
    ".numeric-question-right-answer",
  )?.textContent;
  const preHydratedHistory = panel.querySelector(".attempts-list")?.textContent;

  startArtifactPage(
    {
      deployed: true,
      viewer: "owner",
      artifactId,
      contentHash,
      questions: questionsInDocument(),
    },
    memoryTransport({ contentHash, attempts: keptAttempts }),
  );
  await Promise.resolve();

  expect(choice.querySelector(".question-status")?.getAttribute("aria-live")).toBe("off");
  expect(choice.querySelector(".question-status")?.textContent).toBe(preHydratedChoiceStatus);
  expect(attempt.querySelector("[data-part=where]")?.textContent).toBe(preHydratedWhere);
  expect(numeric.querySelector(".numeric-question-right-answer")?.textContent).toBe(
    preHydratedNumericRight,
  );
  expect(panel.querySelector(".attempts-list")?.textContent).toBe(preHydratedHistory);
});
