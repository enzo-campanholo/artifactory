// ArtifactLayout writes this inline right before `#artifact-end` (which `<link rel="expect"
// blocking="render">` holds the first paint for), so kept answers, attempt summaries and notes
// paint in their final shape on the first frame without waiting for the module graph.
/* global customElements, document, Element, HTMLDetailsElement, HTMLElement, HTMLInputElement, HTMLTextAreaElement, localStorage */
{
  if (document.querySelector("artifact-note") !== null && !customElements.get("artifact-note")) {
    class ArtifactNote extends HTMLElement {
      constructor() {
        super();
        this.addEventListener("click", (event) => {
          if (!(event.target instanceof Element)) return;
          const marker = event.target.closest(".note-marker");
          if (marker === null) return;
          marker.setAttribute(
            "aria-expanded",
            String(marker.getAttribute("aria-expanded") !== "true"),
          );
        });
      }
    }
    customElements.define("artifact-note", ArtifactNote);
  }

  const root = document.documentElement;
  const { artifactId, viewer } = root.dataset;
  const deployed = document.currentScript?.dataset.deployed !== undefined;

  /**
   * @typedef {{ questionId: string, response: unknown, mark: "right" | "wrong", answeredAt: string }} KeptAnswer
   * @typedef {{ id: string, startedAt: string, answers: KeptAnswer[] }} KeptAttempt
   * @typedef {{ id: string, kind: string, key?: unknown }} PageQuestion
   */
  /** @type {KeptAttempt[]} */
  let attempts = [];
  if (deployed && viewer !== "visitor" && artifactId !== undefined) {
    try {
      const parsed = /** @type {unknown} */ (
        JSON.parse(localStorage.getItem(`artifactory:artifact-state:${artifactId}`) ?? "[]")
      );
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      if (Array.isArray(parsed)) attempts = /** @type {KeptAttempt[]} */ (parsed);
    } catch {
      // A copy that can't be read paints nothing, and the store fills the page in.
    }
  }

  /** @type {KeptAttempt | undefined} */
  const latest = attempts.reduce(
    (chosen, candidate) =>
      chosen === undefined || candidate.startedAt > chosen.startedAt ? candidate : chosen,
    /** @type {KeptAttempt | undefined} */ (undefined),
  );

  if (latest !== undefined) {
    // typescript-eslint checks the uncast call, not the JSDoc cast TypeScript reads.
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    const questions = /** @type {PageQuestion[]} */ (
      JSON.parse(document.getElementById("artifact-questions")?.textContent ?? "[]")
    );
    const numbered = questions.map((question, index) => ({ ...question, number: index + 1 }));
    const questionById = new Map(numbered.map((question) => [question.id, question]));
    const pt = root.lang.startsWith("pt");
    const t = pt
      ? {
          right: "Correta",
          wrong: "Incorreta",
          ownRight: "Acertei",
          ownWrong: "Errei",
          answered: "Respondidas",
          rightAnswer: "Resposta certa",
          rightAnswerColon: "Resposta certa:",
          separator: ",",
          question: "Questão",
          questions: (n = 0) => (n === 1 ? "1 questão." : `${String(n)} questões.`),
          startAt: (n = 0) => `Começar pela questão ${String(n)}`,
          stoppedAt: (n = 0) => `Você parou na questão ${String(n)}.`,
          goTo: (n = 0) => `Ir para a questão ${String(n)}`,
          allAnswered: "Todas as questões respondidas.",
          toRevisit: "Ver o que revisar",
          toEnd: "Ir para o fim da página",
          shown: "esta tentativa",
          finished: "concluída",
          unfinished: "não concluída",
        }
      : {
          right: "Right",
          wrong: "Wrong",
          ownRight: "I got it right",
          ownWrong: "I got it wrong",
          answered: "Answered",
          rightAnswer: "Right answer",
          rightAnswerColon: "Right answer:",
          separator: ".",
          question: "Question",
          questions: (n = 0) => (n === 1 ? "1 question." : `${String(n)} questions.`),
          startAt: (n = 0) => `Start with question ${String(n)}`,
          stoppedAt: (n = 0) => `You stopped at question ${String(n)}.`,
          goTo: (n = 0) => `Go to question ${String(n)}`,
          allAnswered: "Every question answered.",
          toRevisit: "See what to revisit",
          toEnd: "Go to the end of the page",
          shown: "this attempt",
          finished: "finished",
          unfinished: "not finished",
        };

    /** @type {Record<string, string>} */
    const supers = {
      0: "⁰",
      1: "¹",
      2: "²",
      3: "³",
      4: "⁴",
      5: "⁵",
      6: "⁶",
      7: "⁷",
      8: "⁸",
      9: "⁹",
      "-": "⁻",
    };
    const inConvention = (written = "") => {
      const [mantissa = "", exponent] = written.trim().split(/[eE]/);
      const number = mantissa.replace(/^\+/, "").replace(/^-/, "−").replace(".", t.separator);
      if (exponent === undefined) return number;
      const power = exponent.replace(/^\+/, "").replace(/^(-?)0+(?=\d)/, "$1");
      return `${number} × 10${power.replace(/[\d-]/g, (digit) => supers[digit] ?? digit)}`;
    };
    /** @param {{ value: string, tolerance?: number, relativeTolerance?: number }} key */
    const formatNumeric = (key, unit = "") => {
      const value = inConvention(key.value);
      const inUnit = unit === "" ? "" : ` ${unit}`;
      if ((key.tolerance ?? 0) > 0) {
        return `${value} ± ${inConvention(String(key.tolerance))}${inUnit}`;
      }
      if ((key.relativeTolerance ?? 0) > 0) {
        const percent = String(Number(((key.relativeTolerance ?? 0) * 100).toPrecision(12)));
        return `${value}${inUnit} ± ${inConvention(percent)} %`;
      }
      return `${value}${inUnit}`;
    };

    /** @type {Map<string, { response: unknown, mark: "right" | "wrong" }>} */
    const answeredById = new Map();
    for (const saved of latest.answers) {
      const question = questionById.get(saved.questionId);
      if (question === undefined) continue;
      const mark =
        question.kind === "single-choice" && question.key !== undefined
          ? saved.response === question.key
            ? "right"
            : "wrong"
          : saved.mark;
      answeredById.set(saved.questionId, { response: saved.response, mark });
    }

    const letters = "abcdefghijklmnopqrstuvwxyz";
    for (const box of document.querySelectorAll(
      "artifact-single-choice, artifact-numeric, artifact-open-question, artifact-matching",
    )) {
      if (!(box instanceof HTMLElement)) continue;
      if (box.localName === "artifact-matching") {
        const rows = [...box.querySelectorAll("[data-question-id]")].filter(
          (row) => row instanceof HTMLElement,
        );
        let allAnswered = rows.length > 0;
        for (const row of rows) {
          const id = row.dataset.questionId ?? "";
          const question = questionById.get(id);
          const answer = answeredById.get(id);
          if (question === undefined || answer === undefined) {
            allAnswered = false;
            continue;
          }
          const rightChoice = row.dataset.questionKey;
          for (const input of row.querySelectorAll("input")) {
            input.checked = input.value === JSON.stringify(answer.response);
            input
              .closest("label")
              ?.toggleAttribute(
                "data-right-answer",
                answer.mark === "wrong" && input.value === rightChoice,
              );
          }
          for (const fieldset of row.querySelectorAll("fieldset")) fieldset.disabled = true;
          row.dataset.mark = answer.mark;
          row.dataset.status = "saved";
          const markEl = row.querySelector(".matching-item-mark");
          if (markEl !== null) {
            markEl.setAttribute("aria-live", "off");
            const name = `${t.question} ${String(question.number)}`;
            const letter = letters[Number(rightChoice) - 1] ?? "";
            markEl.textContent =
              answer.mark === "right"
                ? `${name}: ${t.right}`
                : `${name}: ${t.wrong} · ${t.rightAnswer}: ${letter})`;
          }
        }
        if (allAnswered) {
          box.dataset.status = "saved";
          const explanation = box.querySelector(":scope > form > .question-explanation");
          if (explanation instanceof HTMLElement) explanation.hidden = false;
          const status = box.querySelector(".question-status");
          if (status !== null) {
            status.setAttribute("aria-live", "off");
            status.textContent = t.answered;
          }
        }
        continue;
      }

      const id = box.dataset.questionId ?? "";
      const question = questionById.get(id);
      const answer = answeredById.get(id);
      if (question === undefined || answer === undefined) continue;
      for (const fieldset of box.querySelectorAll("fieldset")) fieldset.disabled = true;
      box.dataset.mark = answer.mark;
      box.dataset.status = "saved";

      if (box.localName === "artifact-single-choice") {
        for (const option of box.querySelectorAll("input")) {
          option.checked = option.value === JSON.stringify(answer.response);
        }
        if (answer.mark === "wrong" && box.dataset.questionKey !== undefined) {
          const descriptionId = `${box.id}--right-answer`;
          for (const option of box.querySelectorAll("li")) {
            const radio = option.querySelector("input");
            if (radio?.value !== box.dataset.questionKey) continue;
            option.setAttribute("data-right-answer", "");
            radio.setAttribute("aria-describedby", descriptionId);
            const description = document.createElement("span");
            description.id = descriptionId;
            description.hidden = true;
            description.textContent = t.rightAnswer;
            option.append(description);
          }
        }
      } else if (box.localName === "artifact-numeric") {
        const field = box.querySelector("input");
        if (field instanceof HTMLInputElement) {
          field.value = typeof answer.response === "string" ? answer.response : "";
          if (answer.mark === "wrong" && box.dataset.questionKey !== undefined) {
            const lineId = `${box.id}--right-answer`;
            const unit = box.querySelector(".numeric-question-unit");
            // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
            const key =
              /** @type {{ value: string, tolerance?: number, relativeTolerance?: number }} */ (
                JSON.parse(box.dataset.questionKey)
              );
            const line = document.createElement("p");
            line.id = lineId;
            line.className = "numeric-question-right-answer";
            const label = document.createElement("span");
            label.className = "numeric-question-right-answer-label";
            label.textContent = t.rightAnswerColon;
            const value = document.createElement("span");
            value.className = "numeric-question-right-answer-value";
            value.textContent = formatNumeric(key, unit?.textContent.trim() ?? "");
            line.append(label, " ", value);
            (field.closest(".numeric-question-answer") ?? field).after(line);
            const described = unit === null ? [lineId] : [unit.id, lineId];
            field.setAttribute("aria-describedby", described.join(" "));
          }
        }
      } else {
        const field = box.querySelector("textarea");
        if (field instanceof HTMLTextAreaElement) {
          field.value = typeof answer.response === "string" ? answer.response : "";
          field.readOnly = true;
        }
        const details = box.querySelector("details");
        if (details instanceof HTMLDetailsElement) details.open = true;
      }

      const explanation = box.querySelector(":scope > form > .question-explanation");
      if (explanation instanceof HTMLElement) explanation.hidden = false;
      const status = box.querySelector(".question-status");
      if (status !== null) {
        status.setAttribute("aria-live", "off");
        status.textContent =
          question.key === undefined
            ? answer.mark === "right"
              ? t.ownRight
              : t.ownWrong
            : answer.mark === "right"
              ? t.right
              : t.wrong;
      }
    }

    const answeredCount = answeredById.size;
    const lastAnswered = numbered.findLastIndex(({ id }) => answeredById.has(id));
    const stopping =
      numbered.slice(lastAnswered + 1).find(({ id }) => !answeredById.has(id)) ??
      numbered.find(({ id }) => !answeredById.has(id));
    const stoppedNumber = stopping?.number;
    const wrong = new Set(
      numbered.filter(({ id }) => answeredById.get(id)?.mark === "wrong").map(({ id }) => id),
    );

    for (const attemptEl of document.querySelectorAll("artifact-attempt")) {
      for (const part of attemptEl.querySelectorAll("[data-part=where]")) {
        part.textContent =
          stoppedNumber === undefined
            ? t.allAnswered
            : answeredCount === 0
              ? t.questions(numbered.length)
              : t.stoppedAt(stoppedNumber);
      }
      for (const part of attemptEl.querySelectorAll("[data-part=resume-label]")) {
        part.textContent =
          stoppedNumber === undefined
            ? wrong.size === 0
              ? t.toEnd
              : t.toRevisit
            : answeredCount === 0
              ? t.startAt(stoppedNumber)
              : t.goTo(stoppedNumber);
      }
      for (const button of attemptEl.querySelectorAll("[data-action=start-over]")) {
        if ("disabled" in button) button.disabled = answeredCount === 0;
      }
      for (const item of attemptEl.querySelectorAll("[data-wrong-for]")) {
        if (item instanceof HTMLElement) item.hidden = !wrong.has(item.dataset.wrongFor ?? "");
      }
      for (const part of attemptEl.querySelectorAll("[data-part=wrong]")) {
        if (part instanceof HTMLElement) part.hidden = wrong.size === 0;
      }
      for (const part of attemptEl.querySelectorAll("[data-part=none-wrong]")) {
        if (part instanceof HTMLElement) part.hidden = wrong.size > 0;
      }
    }

    const panel = document.querySelector("artifact-attempts-panel");
    if (panel !== null) {
      const sorted = [...attempts].sort((a, b) => b.startedAt.localeCompare(a.startedAt));
      const formatter = new Intl.DateTimeFormat(pt ? "pt-BR" : "en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
      });
      const formatDate = (iso = "") => {
        const parts = formatter.formatToParts(new Date(iso));
        const part = (type = "") => parts.find((candidate) => candidate.type === type)?.value ?? "";
        return `${part("day")} ${part("month")} ${part("year")}, ${part("hour")}:${part("minute")}`;
      };
      const none = panel.querySelector(".attempts-none");
      if (none instanceof HTMLElement) none.hidden = sorted.length > 0;
      const list = panel.querySelector(".attempts-list");
      if (list !== null) {
        list.replaceChildren(
          ...sorted.map((attempt, index) => {
            const shown = attempt.id === latest.id;
            const ids = new Set(attempt.answers.map(({ questionId }) => questionId));
            const finished = numbered.every(({ id }) => ids.has(id));
            const date = document.createElement("time");
            date.dateTime = attempt.startedAt;
            date.textContent = formatDate(attempt.startedAt);
            const state = document.createElement("span");
            state.textContent = shown ? t.shown : finished ? t.finished : t.unfinished;
            const row = document.createElement("li");
            row.toggleAttribute("data-shown", shown);
            row.hidden = index >= 5;
            row.append(date, state);
            return row;
          }),
        );
      }
      const showAll = panel.querySelector(".attempts-show-all");
      if (showAll instanceof HTMLElement) showAll.hidden = sorted.length <= 5;
    }
  }
}
