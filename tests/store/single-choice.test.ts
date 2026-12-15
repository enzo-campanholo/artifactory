import { mountQuestion } from "./rendered-question.ts";
import "@artifactory/design-system/single-choice-element";
import type { SavedAttempt } from "@artifactory/design-system/saved-state";
import type { MemoryTransport } from "@artifactory/design-system/state";
import { afterEach, expect, test, vi } from "vitest";
import Capital from "./capital.mdx";
import {
  artifactId,
  capital,
  checked,
  nextChange,
  openPage,
  returnToTab,
  savedAttempts,
  seededTransport,
} from "./seeded-page.ts";

async function mountSingleChoice() {
  await mountQuestion(Capital);
  const question = document.querySelector<HTMLElement>("artifact-single-choice");
  const explanation = document.querySelector<HTMLElement>(".question-explanation");
  const check = document.querySelector<HTMLButtonElement>(".question-check");
  const status = document.querySelector(".question-status");
  if (question === null || explanation === null || check === null || status === null) {
    throw new Error("not mounted");
  }
  const choose = (option: 1 | 2) => {
    const radio = question.querySelector<HTMLInputElement>(`input[value="${String(option)}"]`);
    if (radio === null) throw new Error(`no option ${String(option)}`);
    radio.checked = true;
    radio.dispatchEvent(new Event("input", { bubbles: true }));
  };
  const rightOptionTicked = () => question.querySelector("li[data-right-answer]") !== null;
  return { question, explanation, check, status, choose, rightOptionTicked };
}

async function loadedSingleChoice(transport: MemoryTransport, startFrom: SavedAttempt[] = []) {
  const store = openPage(transport, [capital], startFrom);
  const mounted = await mountSingleChoice();
  await checked(store);
  return { ...mounted, store };
}

function attemptWith(response: number, mark: "right" | "wrong"): SavedAttempt {
  return {
    id: "first-attempt",
    startedAt: "2026-10-01T10:00:00.000Z",
    answers: [{ questionId: "capital", response, mark, answeredAt: "2026-10-01T10:00:00.000Z" }],
  };
}

afterEach(() => {
  document.body.innerHTML = "";
});

test("the explanation stays hidden until the answer saves, then shows with focus left on the status", async () => {
  const { explanation, check, status, choose, question } =
    await loadedSingleChoice(seededTransport());
  expect(explanation.hidden).toBe(true);
  choose(2);

  check.focus();
  check.click();

  expect(question.dataset.status).toBe("saving");
  expect(explanation.hidden).toBe(true);
  await vi.waitFor(() => {
    expect(question.dataset.status).toBe("saved");
  });
  expect(explanation.hidden).toBe(false);
  expect(document.activeElement).toBe(status);
});

test("a wrong answer shows the explanation once saved, with the right option ticked", async () => {
  const { explanation, check, choose, question, rightOptionTicked } =
    await loadedSingleChoice(seededTransport());
  choose(1);

  check.click();

  expect(rightOptionTicked()).toBe(false);
  expect(explanation.hidden).toBe(true);
  await vi.waitFor(() => {
    expect(question.dataset.status).toBe("saved");
  });
  expect(question.dataset.mark).toBe("wrong");
  expect(rightOptionTicked()).toBe(true);
  expect(explanation.hidden).toBe(false);
});

test("a locked answer this device last showed shows the explanation as soon as the store starts", async () => {
  openPage(
    {
      load: () => new Promise<never>(() => undefined),
      save: () => new Promise<never>(() => undefined),
    },
    [capital],
    [attemptWith(1, "wrong")],
  );

  const { explanation } = await mountSingleChoice();

  expect(explanation.hidden).toBe(false);
});

test("an answer loaded from the server shows the explanation", async () => {
  const { explanation, question } = await loadedSingleChoice(
    seededTransport([attemptWith(2, "right")]),
  );

  expect(question.dataset.status).toBe("saved");
  expect(explanation.hidden).toBe(false);
});

test("an answer given first on another device shows the explanation", async () => {
  const transport = seededTransport();
  const { explanation, check, choose, status } = await loadedSingleChoice(transport);
  transport.forced.add("answered elsewhere");
  choose(2);

  check.click();

  await vi.waitFor(() => {
    expect(status.textContent).toBe("Right · Already answered on another device");
  });
  expect(explanation.hidden).toBe(false);
});

test("an answer that didn't save keeps the explanation hidden until 'Try saving again' saves it", async () => {
  const transport = seededTransport();
  const { explanation, check, choose, question, rightOptionTicked } =
    await loadedSingleChoice(transport);
  transport.forced.add("save fails");
  choose(1);
  check.click();
  await vi.waitFor(() => {
    expect(question.dataset.status).toBe("not-saved");
  });
  expect(explanation.hidden).toBe(true);
  expect(rightOptionTicked()).toBe(false);
  transport.forced.delete("save fails");

  question.querySelector<HTMLButtonElement>(".question-recovery button")?.click();

  await vi.waitFor(() => {
    expect(question.dataset.status).toBe("saved");
  });
  expect(explanation.hidden).toBe(false);
});

test("an answer lost to a sign-out keeps the explanation hidden", async () => {
  const transport = seededTransport();
  const { explanation, check, choose, status } = await loadedSingleChoice(transport);
  transport.forced.add("signed out");
  choose(2);

  check.click();

  await vi.waitFor(() => {
    expect(status.textContent).toBe("Not saved · Signed out");
  });
  expect(explanation.hidden).toBe(true);
});

test("Start over hides the explanation again, and Undo brings it back", async () => {
  const { explanation, store } = await loadedSingleChoice(
    seededTransport([attemptWith(1, "wrong")]),
  );

  store.answers.startOver();

  expect(explanation.hidden).toBe(true);
  store.answers.undoStartOver();
  expect(explanation.hidden).toBe(false);
});

test("a switch to another device's attempt that hasn't answered the question hides the explanation", async () => {
  const transport = seededTransport([attemptWith(2, "right")]);
  const { explanation, store } = await loadedSingleChoice(transport, [attemptWith(2, "right")]);
  await transport.save(artifactId, "second-attempt", {
    questionId: "river",
    response: 1,
    mark: "right",
  });

  const refreshed = nextChange(store);
  returnToTab();
  await refreshed;

  expect(store.answers.notices.attemptSwitched).toBe(true);
  expect(explanation.hidden).toBe(true);
});

test("the saved answer is only the option chosen and its mark, explanation or not", async () => {
  const transport = seededTransport();
  const { check, choose, question } = await loadedSingleChoice(transport);
  choose(2);

  check.click();
  await vi.waitFor(() => {
    expect(question.dataset.status).toBe("saved");
  });

  const [attempt] = await savedAttempts(transport);
  const [answer] = attempt?.answers ?? [];
  expect(attempt?.answers).toHaveLength(1);
  expect(Object.keys(answer ?? {}).sort()).toEqual([
    "answeredAt",
    "mark",
    "questionId",
    "response",
  ]);
  expect(answer).toMatchObject({ questionId: "capital", response: 2, mark: "right" });
});

test("an option the browser restores over a saved answer gives way to the saved one at the store's next change", async () => {
  const transport = seededTransport([attemptWith(2, "right")]);
  const { question, store } = await loadedSingleChoice(transport, [attemptWith(2, "right")]);
  const option = (value: number) =>
    question.querySelector<HTMLInputElement>(`input[value="${String(value)}"]`);
  expect(option(2)?.checked).toBe(true);
  // Form restoration writes the control with no input event, then the page shows again.
  const restored = option(1);
  if (restored === null) throw new Error("no option 1");
  restored.checked = true;
  window.dispatchEvent(new Event("pageshow"));

  const refreshed = nextChange(store);
  returnToTab();
  await refreshed;

  expect(option(2)?.checked).toBe(true);
  expect(option(1)?.checked).toBe(false);
});
