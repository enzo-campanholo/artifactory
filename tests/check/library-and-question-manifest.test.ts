import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { Window } from "happy-dom";
import { libraryQuestionsInBlock } from "@artifactory/design-system/question-html";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  checkTimeout,
  createFixtureRepo,
  type CheckRun,
  type FixtureRepo,
} from "./fixture-repo.ts";

function artifact(frontmatter: string[], body = ["Texto."]): string {
  return ["---", ...frontmatter, "---", "", ...body, ""].join("\n");
}

const limitsBody = [
  'import SingleChoice from "@artifactory/design-system/single-choice";',
  "",
  "O limite de $1/x$ quando $x$ cresce é zero.",
  "",
  '<SingleChoice id="limite-de-1-sobre-x" answer={1}>',
  "",
  "Qual é o limite de $1/x$ quando $x$ cresce?",
  "",
  "1. $0$",
  "2. $1$",
  "",
  "</SingleChoice>",
];

interface ManifestEntry {
  contentHash: string;
  questions: { id: string; kind: string; key?: unknown }[];
}

describe("a repo with published artifacts and drafts, some with questions", () => {
  let repo: FixtureRepo;
  let run: CheckRun;
  let manifest: Record<string, ManifestEntry>;

  beforeAll(async () => {
    repo = await createFixtureRepo({
      "artifacts/derivadas/index.mdx": artifact(
        [
          "id: d3r1v4d4",
          "title: Derivadas",
          "subject: Cálculo",
          "lang: pt-BR",
          "published: 2026-08-30",
        ],
        [
          'import Matching from "@artifactory/design-system/matching";',
          'import NumericQuestion from "@artifactory/design-system/numeric-question";',
          'import OpenQuestion from "@artifactory/design-system/open-question";',
          'import SingleChoice from "@artifactory/design-system/single-choice";',
          "",
          '<SingleChoice id="regra-da-potencia" answer={2}>',
          "",
          "Qual é a derivada de $x^2$?",
          "",
          "1. $x$",
          "2. $2x$",
          "",
          "---",
          "",
          "a) esquece o expoente que desce. Pela regra da potência:",
          "",
          "1. o expoente $2$ desce como fator;",
          "2. o novo expoente é $2 - 1 = 1$.",
          "",
          "```python",
          "derivada = 2 * x",
          "```",
          "",
          "</SingleChoice>",
          "",
          "## Definição",
          "",
          "A derivada é o limite da razão incremental.",
          "",
          "## A derivada de $x^n$",
          "",
          '<OpenQuestion id="por-que-2x">',
          "",
          "Por que a derivada de $x^2$ é $2x$?",
          "",
          "---",
          "",
          "Pela definição de derivada como limite.",
          "",
          "</OpenQuestion>",
          "",
          '<NumericQuestion id="derivada-em-3" answer="6">',
          "",
          "Quanto vale a derivada de $x^2$ em $x = 3$?",
          "",
          "---",
          "",
          "Pela regra da potência, a derivada é $2x$:",
          "",
          "1. em $x = 3$, ela vale $2 \\cdot 3$;",
          "2. logo, $6$.",
          "",
          "</NumericQuestion>",
          "",
          '<Matching answers={{ "derivada-de-x3": 2, "derivada-de-constante": 1 }}>',
          "",
          "Qual é a derivada de cada função?",
          "",
          "1. $0$",
          "2. $3x^2$",
          "3. $x$",
          "",
          "---",
          "",
          "- $x^3$",
          "- $5$",
          "",
          "---",
          "",
          "Pela regra da potência:",
          "",
          "- o expoente $3$ desce como fator;",
          "- uma constante não varia, e sua derivada é $0$.",
          "",
          "</Matching>",
        ],
      ),
      "artifacts/bases-nitrogenadas/index.mdx": artifact([
        "id: b4s3sn1t",
        "title: Bases nitrogenadas",
        "subject: Bioquímica",
        "lang: pt-BR",
        "published: 2026-10-12",
      ]),
      "artifacts/limites/index.mdx": artifact(
        [
          "id: l1m1t3s1",
          "title: Limites",
          "subject: Cálculo",
          "lang: pt-BR",
          "published: 2026-10-14",
        ],
        limitsBody,
      ),
      "artifacts/limites-copia/index.mdx": artifact(
        [
          "id: l1m1t3s2",
          "title: Limites",
          "subject: Cálculo",
          "lang: pt-BR",
          "published: 2026-10-11",
          "public: true",
          "formerSlugs: [limites-antigo]",
        ],
        limitsBody,
      ),
      "artifacts/limites-revisado/index.mdx": artifact(
        [
          "id: l1m1t3s3",
          "title: Limites",
          "subject: Cálculo",
          "lang: pt-BR",
          "published: 2026-10-10",
        ],
        ["O limite de $1/x$ quando $x$ cresce é nulo."],
      ),
      "artifacts/teoria-acido-base/index.mdx": artifact([
        "id: 4c1d0sb4",
        "title: Ácidos e bases",
        "subject: Química",
        "lang: pt-BR",
        "published: 2026-10-12",
      ]),
      "artifacts/eigenvalues/index.mdx": artifact(
        [
          "id: e1g3nv4l",
          "title: Eigenvalues",
          "subject: Linear Algebra",
          "lang: en",
          "published: 2026-10-13",
        ],
        [
          'import Matching from "@artifactory/design-system/matching";',
          'import NumericQuestion from "@artifactory/design-system/numeric-question";',
          'import SingleChoice from "@artifactory/design-system/single-choice";',
          "",
          '<NumericQuestion id="spring-frequency" answer="10" tolerance={0.05} unit="rad/s">',
          "",
          "A $2\\,\\mathrm{kg}$ mass hangs on a spring with $k = 200\\,\\mathrm{N/m}$. What is its angular frequency $\\omega$?",
          "",
          "</NumericQuestion>",
          "",
          "## Special matrices",
          "",
          '<Matching answers={{ "identity-matrix": 1, "zero-matrix": 2, "rotation-matrix": 4 }}>',
          "",
          "Which real eigenvalues does each $2 \\times 2$ matrix have?",
          "",
          "1. Only $1$",
          "2. Only $0$",
          "3. Only $-1$",
          "4. None",
          "",
          "---",
          "",
          "- The identity $I$",
          "- The zero matrix",
          "- A rotation by $90°$",
          "",
          "</Matching>",
          "",
          '<SingleChoice id="identity-eigenvalue" answer={1}>',
          "",
          "What is every eigenvalue of the identity matrix?",
          "",
          "1. $1$",
          "2. $0$",
          "",
          "---",
          "",
          "The identity maps every vector to itself, so $I v = 1 \\cdot v$.",
          "",
          "</SingleChoice>",
          "",
          "## The characteristic polynomial $p(\\lambda) = \\lambda^2$",
          "",
          "Its roots are the eigenvalues.",
          "",
          "## [Diagonalization](#special-matrices)",
          "",
          "A basis of eigenvectors diagonalizes the matrix.",
        ],
      ),
      "artifacts/genetica/index.mdx": artifact(
        [
          "id: g3n3t1c4",
          "title: Genética",
          "subject: Genética",
          "lang: pt-BR",
          "published: 2026-10-01",
          "draft: true",
        ],
        ["## Genes", "", "Texto.", "", "## Alelos", "", "Texto.", "", "## Herança", "", "Texto."],
      ),
      "artifacts/integrais/index.mdx": artifact(
        [
          "id: 1nt3gr41",
          "title: Integrais",
          "subject: Cálculo",
          "lang: pt-BR",
          "published: 2026-10-15",
          "draft: true",
        ],
        [
          'import SingleChoice from "@artifactory/design-system/single-choice";',
          "",
          '<SingleChoice id="regra-da-potencia" answer={1}>',
          "",
          "Qual é uma primitiva de $2x$?",
          "",
          "1. $x^2$",
          "2. $2$",
          "",
          "</SingleChoice>",
        ],
      ),
    });
    run = await repo.check(["--artifacts-only"]);
    manifest = JSON.parse(
      await readFile(join(repo.root, "dist-worker/question-manifest.json"), "utf8"),
    ) as Record<string, ManifestEntry>;
  }, checkTimeout);

  afterAll(() => repo.remove());

  it("passes, since question IDs only need to be unique within an artifact", () => {
    expect(run.summary).toEqual(["pnpm check: 0 failures"]);
    expect(run.exitCode).toBe(0);
  });

  async function builtPage(path: string): Promise<Document> {
    const html = await readFile(join(repo.root, "dist", path, "index.html"), "utf8");
    return new new Window().DOMParser().parseFromString(html, "text/html") as unknown as Document;
  }

  // Only the head is written: the theme and the viewer have to be set there, before the stylesheets
  // and the body. An artifact's head also holds its module scripts, which happy-dom runs at once
  // rather than deferred, so an element defined there would connect before its body is parsed.
  async function setInHead(
    file: string,
    attribute: string,
    device: {
      prefersColorScheme?: "light" | "dark";
      languages?: string[];
      storage: Record<string, string> | "blocked";
    },
  ) {
    const html = await readFile(join(repo.root, "dist", file), "utf8");
    const window = new Window({
      settings: {
        enableJavaScriptEvaluation: true,
        suppressInsecureJavaScriptEnvironmentWarning: true,
        disableJavaScriptFileLoading: true,
        device: { prefersColorScheme: device.prefersColorScheme ?? "light" },
      },
    });
    const { languages = ["en-US", "en"] } = device;
    Object.defineProperty(window.navigator, "languages", { get: () => languages });
    if (device.storage === "blocked") {
      Object.defineProperty(window, "localStorage", {
        get() {
          throw new window.DOMException("The operation is insecure.", "SecurityError");
        },
      });
    } else {
      for (const [key, value] of Object.entries(device.storage)) {
        window.localStorage.setItem(key, value);
      }
    }
    window.document.write(html.slice(0, html.indexOf("</head>")));
    const value = window.document.documentElement.getAttribute(attribute);
    await window.happyDOM.close();
    return value;
  }

  function inLanguage(element: Element | null | undefined, lang: "en" | "pt") {
    const copy = element?.ownerDocument.importNode(element, true);
    const otherLanguage = copy?.querySelectorAll(`[data-lang]:not([data-lang="${lang}"])`) ?? [];
    for (const label of otherLanguage) label.remove();
    const text = (node: Element) => node.textContent.replace(/\s+/g, " ").trim();
    return {
      copy,
      // Astro writes a component's script where it's declared, so the eye's module sits in its row.
      slots: (row: Element | null | undefined) =>
        [...(row?.children ?? [])].filter((slot) => slot.localName !== "script").map(text),
      toggles: [...(copy?.querySelectorAll("button[aria-pressed]") ?? [])].map(text),
    };
  }

  describe("the Library and the drafts page", () => {
    function rows(page: Document): string[] {
      return [...page.querySelectorAll(".library-index > li")].map((row) =>
        [...row.querySelectorAll("*")]
          .filter((element) => element.children.length === 0)
          .map((element) => element.textContent.trim())
          .join(" "),
      );
    }

    function links(page: Document): string[] {
      return [...page.querySelectorAll(".library-index > li a")].map(
        (link) => link.getAttribute("href") ?? "",
      );
    }

    function subjectChoices(page: Document): string[] {
      return [...page.querySelectorAll("select option")].map((option) => option.textContent);
    }

    // In progress and To revisit come from the statuses, so the built page holds only their places.
    function parts(page: Document) {
      const shown = (element: Element) => element.localName !== "script";
      return [...(page.querySelector(".library-desk")?.children ?? [])].filter(shown).map((part) =>
        part.localName === "section"
          ? {
              part: part.querySelector("h2")?.textContent,
              holds: [...part.children].filter(shown).map((child) => child.className),
            }
          : { part: part.className || part.localName, empty: part.childElementCount === 0 },
      );
    }

    it("lists every published artifact in the Library, one line each, newest published first and same-day ones by title", async () => {
      const library = await builtPage("");
      expect(rows(library)).toEqual([
        "Limites 14 Oct 2026",
        "Eigenvalues 13 Oct 2026",
        "Ácidos e bases 12 Oct 2026",
        "Bases nitrogenadas 12 Oct 2026",
        "Limites 11 Oct 2026 Public",
        "Limites 10 Oct 2026",
        "Derivadas 30 Aug 2026",
      ]);
      expect(links(library)).toEqual([
        "/limites/",
        "/eigenvalues/",
        "/teoria-acido-base/",
        "/bases-nitrogenadas/",
        "/limites-copia/",
        "/limites-revisado/",
        "/derivadas/",
      ]);
    });

    it("lists every draft on the drafts page, in the same format and order", async () => {
      const drafts = await builtPage("drafts");
      expect(rows(drafts)).toEqual(["Integrais 15 Oct 2026", "Genética 1 Oct 2026"]);
      expect(links(drafts)).toEqual(["/integrais/", "/genetica/"]);
    });

    it("holds the places of In progress and To revisit, empty, above the list under its heading, with the subject filter between that heading and the list", async () => {
      const inProgress = { part: "library-in-progress", empty: true };
      const revisit = { part: "library-revisit", empty: true };
      expect(parts(await builtPage(""))).toEqual([
        inProgress,
        revisit,
        { part: "All artifacts", holds: ["library-label", "library-filter", "library-index"] },
      ]);
      expect(parts(await builtPage("drafts")), "no filter on two drafts").toEqual([
        inProgress,
        revisit,
        { part: "All drafts", holds: ["library-label", "library-index"] },
      ]);
    });

    it("says Public after the date on a public artifact's row, in English whatever its language, and on no other row", async () => {
      const metaLines = (page: Document) =>
        [...page.querySelectorAll(".library-index > li > p")].map((line) =>
          [...line.children].map((item) => item.textContent.trim()),
        );
      const library = await builtPage("");
      const mark = [...library.querySelectorAll(".library-index > li > p > *")].find(
        (item) => item.textContent.trim() === "Public",
      );
      expect(mark?.closest("[lang]")?.getAttribute("lang")).toBe("en");
      expect(metaLines(library)).toEqual([
        ["14 Oct 2026"],
        ["13 Oct 2026"],
        ["12 Oct 2026"],
        ["12 Oct 2026"],
        ["11 Oct 2026", "Public"],
        ["10 Oct 2026"],
        ["30 Aug 2026"],
      ]);
      expect(metaLines(await builtPage("drafts"))).toEqual([["15 Oct 2026"], ["1 Oct 2026"]]);
    });

    it("offers All and only the subjects in use as subject filters on a list of seven rows or more, and no filter on a shorter one", async () => {
      expect(subjectChoices(await builtPage(""))).toEqual([
        "All",
        "Bioquímica",
        "Cálculo",
        "Linear Algebra",
        "Química",
      ]);
      const drafts = await builtPage("drafts");
      expect(subjectChoices(drafts), "two drafts in two subjects").toEqual([]);
      expect(drafts.querySelector("output")).toBeNull();
    });

    it("carries the number and section of each listed artifact's questions into the Library and the drafts page, in the list's order", async () => {
      async function questionsOn(path: string) {
        const html = await readFile(join(repo.root, "dist", path, "index.html"), "utf8");
        return libraryQuestionsInBlock(html).map(({ artifactId, questions }) => ({
          artifactId,
          questions: questions.map(({ id, number, section }) => {
            if (section === undefined) return { id, number };
            const title = new Window().document.createElement("span");
            title.innerHTML = section;
            return {
              id,
              number,
              section: title.textContent,
              math: [...title.querySelectorAll("math")].map((math) => math.textContent),
            };
          }),
        }));
      }

      expect(await questionsOn("")).toEqual([
        { artifactId: "l1m1t3s1", questions: [{ id: "limite-de-1-sobre-x", number: 1 }] },
        {
          artifactId: "e1g3nv4l",
          questions: [
            { id: "spring-frequency", number: 1 },
            { id: "identity-matrix", number: 2, section: "Special matrices", math: [] },
            { id: "zero-matrix", number: 3, section: "Special matrices", math: [] },
            { id: "rotation-matrix", number: 4, section: "Special matrices", math: [] },
            { id: "identity-eigenvalue", number: 5, section: "Special matrices", math: [] },
          ],
        },
        { artifactId: "l1m1t3s2", questions: [{ id: "limite-de-1-sobre-x", number: 1 }] },
        {
          artifactId: "d3r1v4d4",
          questions: [
            { id: "regra-da-potencia", number: 1 },
            { id: "por-que-2x", number: 2, section: "A derivada de xn", math: ["xn"] },
            { id: "derivada-em-3", number: 3, section: "A derivada de xn", math: ["xn"] },
            { id: "derivada-de-x3", number: 4, section: "A derivada de xn", math: ["xn"] },
            { id: "derivada-de-constante", number: 5, section: "A derivada de xn", math: ["xn"] },
          ],
        },
      ]);
      expect(await questionsOn("drafts")).toEqual([
        { artifactId: "1nt3gr41", questions: [{ id: "regra-da-potencia", number: 1 }] },
      ]);
    });

    it("stamps one build ID into the Library, the drafts page and the Worker", async () => {
      const buildId = (page: Document) => page.documentElement.getAttribute("data-build-id");
      const workerBuildId = JSON.parse(
        await readFile(join(repo.root, "dist-worker/build-id.json"), "utf8"),
      ) as unknown;

      expect(workerBuildId).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
      );
      expect(buildId(await builtPage(""))).toBe(workerBuildId);
      expect(buildId(await builtPage("drafts"))).toBe(workerBuildId);
    });

    it("links the Library and the drafts page to each other", async () => {
      const outsideTheList = (page: Document) =>
        [...page.querySelectorAll("a")]
          .filter((link) => link.closest("ol") === null)
          .map((link) => link.getAttribute("href"));
      expect(outsideTheList(await builtPage(""))).toEqual(["/drafts/"]);
      expect(outsideTheList(await builtPage("drafts"))).toEqual(["/"]);
    });

    it("holds the eye in the running head, between artifactory and the link to the other list", async () => {
      function runningHead(page: Document) {
        const { copy, slots, toggles } = inLanguage(
          page.querySelector("main")?.firstElementChild,
          "en",
        );
        return { slots: slots(copy), toggles };
      }
      expect(runningHead(await builtPage(""))).toEqual({
        slots: ["artifactory", "Dark theme", "Drafts"],
        toggles: ["Dark theme"],
      });
      expect(runningHead(await builtPage("drafts"))).toEqual({
        slots: ["artifactory", "Dark theme", "Library"],
        toggles: ["Dark theme"],
      });
    });
  });

  describe("a single choice's explanation", () => {
    async function singleChoice(slug: string, id: string, lang: "en" | "pt") {
      const page = await builtPage(slug);
      const question = page.querySelector(`#q-${id}`);
      const options = question?.querySelector(".single-choice-options");
      const explanation = question?.querySelector(".question-explanation");
      const { copy } = inLanguage(explanation, lang);
      const text = (node: Element | null | undefined) =>
        node?.textContent.replace(/\s+/g, " ").trim();
      return {
        options: [...(options?.querySelectorAll(":scope > li") ?? [])].map(text),
        hidden: explanation?.hasAttribute("hidden"),
        afterOptions:
          options !== null &&
          options !== undefined &&
          explanation !== null &&
          explanation !== undefined &&
          (options.compareDocumentPosition(explanation) & 4) !== 0,
        heading: text(copy?.querySelector(".question-revealed-heading")),
        content: copy?.querySelector(".question-revealed-content"),
      };
    }

    it("comes after the options, hidden, under its heading in the artifact's language, and a list or code in it is no option", async () => {
      const pt = await singleChoice("derivadas", "regra-da-potencia", "pt");
      expect(pt).toMatchObject({
        options: ["x", "2x"],
        hidden: true,
        afterOptions: true,
        heading: "Explicação",
      });
      expect(
        [...(pt.content?.querySelectorAll("ol > li") ?? [])].map((li) => li.textContent),
      ).toEqual(["o expoente 2 desce como fator;", "o novo expoente é 2−1=1."]);
      expect(pt.content?.querySelector("pre code")?.textContent).toBe("derivada = 2 * x");

      const en = await singleChoice("eigenvalues", "identity-eigenvalue", "en");
      expect(en).toMatchObject({
        options: ["1", "0"],
        hidden: true,
        afterOptions: true,
        heading: "Explanation",
      });
      expect(en.content?.textContent.replace(/\s+/g, " ").trim()).toBe(
        "The identity maps every vector to itself, so Iv=1⋅v.",
      );
    });

    it("isn't there on a single choice written without one", async () => {
      const page = await builtPage("limites");
      expect(page.querySelector("#q-limite-de-1-sobre-x .question-explanation")).toBeNull();
    });
  });

  describe("a numeric question's explanation", () => {
    it("comes after the field, hidden, under its heading in the artifact's language, and leaves the question as what comes before `---`", async () => {
      const page = await builtPage("derivadas");
      const question = page.querySelector("#q-derivada-em-3");
      const field = question?.querySelector(".numeric-question-answer");
      const explanation = question?.querySelector(".question-explanation");
      const { copy } = inLanguage(explanation, "pt");
      const text = (node: Element | null | undefined) =>
        node?.textContent.replace(/\s+/g, " ").trim();

      expect(text(question?.querySelector(".question-prompt"))).toBe(
        "Quanto vale a derivada de x2 em x=3?",
      );
      expect(explanation?.hasAttribute("hidden")).toBe(true);
      expect(
        field !== null &&
          field !== undefined &&
          explanation !== null &&
          explanation !== undefined &&
          (field.compareDocumentPosition(explanation) & 4) !== 0,
      ).toBe(true);
      expect(text(copy?.querySelector(".question-revealed-heading"))).toBe("Explicação");
      const content = copy?.querySelector(".question-revealed-content");
      expect(text(content?.querySelector("p"))).toBe("Pela regra da potência, a derivada é 2x:");
      expect([...(content?.querySelectorAll("ol > li") ?? [])].map(text)).toEqual([
        "em x=3, ela vale 2⋅3;",
        "logo, 6.",
      ]);
      expect(
        question?.querySelector("#q-derivada-em-3--field")?.hasAttribute("aria-describedby"),
      ).toBe(false);
    });

    it("isn't there on a numeric question written without one", async () => {
      const page = await builtPage("eigenvalues");
      expect(page.querySelector("#q-spring-frequency .question-explanation")).toBeNull();
      expect(
        page.querySelector("#q-spring-frequency--field")?.getAttribute("aria-describedby"),
      ).toBe("q-spring-frequency--unit");
    });
  });

  describe("a matching between other questions", () => {
    async function matching(lang: "en" | "pt") {
      const page = await builtPage("eigenvalues");
      const { copy } = inLanguage(page.querySelector("artifact-matching"), lang);
      const text = (node: Element | null | undefined) =>
        node?.textContent.replace(/\s+/g, " ").trim();
      // The page prints a question's number from the number the frame writes on its header.
      const header = copy?.querySelector(".question-number");
      return {
        page,
        box: copy,
        header: `${text(header) ?? ""} ${header?.getAttribute("data-number") ?? ""}`,
        hint: text(copy?.querySelector(".question-hint")),
        options: [...(copy?.querySelectorAll(".matching-options > li") ?? [])].map(text),
        rows: [...(copy?.querySelectorAll(".matching-item") ?? [])].map((row) => ({
          anchor: row.id,
          number: row.querySelector(".matching-item-number")?.getAttribute("data-number"),
          item: text(row.querySelector(".matching-item-text")),
          letters: [...row.querySelectorAll("label")].map(text),
        })),
      };
    }

    it("heads one box with its items' range and the hint, letters the options once and gives each item its own numbered row of letters, before the page's script runs", async () => {
      const { box, header, hint, options, rows } = await matching("en");
      expect(box?.hasAttribute("data-question-id")).toBe(false);
      expect(header).toBe("Questions 2–4");
      expect(hint).toBe("Match");
      expect(options).toEqual(["a) Only 1", "b) Only 0", "c) Only −1", "d) None"]);
      expect(rows).toEqual([
        {
          anchor: "q-identity-matrix",
          number: "2",
          item: "The identity I",
          letters: ["a", "b", "c", "d"],
        },
        {
          anchor: "q-zero-matrix",
          number: "3",
          item: "The zero matrix",
          letters: ["a", "b", "c", "d"],
        },
        {
          anchor: "q-rotation-matrix",
          number: "4",
          item: "A rotation by 90°",
          letters: ["a", "b", "c", "d"],
        },
      ]);
      const pt = await matching("pt");
      expect([pt.header, pt.hint]).toEqual(["Questões 2–4", "Associe"]);
    });

    it("lists each item to revisit by its own number, and the question after the set continues the series", async () => {
      const { page } = await matching("en");
      const revisit = (id: string) =>
        page.querySelector(`[data-wrong-for="${id}"] a [data-lang="en"]`)?.textContent.trim();
      const link = (id: string) =>
        page.querySelector(`[data-wrong-for="${id}"] a`)?.getAttribute("href");
      expect(revisit("zero-matrix")).toBe("Question 3");
      expect(link("zero-matrix")).toBe("#q-zero-matrix");
      expect(revisit("identity-eigenvalue")).toBe("Question 5");
    });
  });

  describe("a matching's explanation", () => {
    it("comes after the item rows, hidden, under its heading in the artifact's language, and a list in it is no item", async () => {
      const page = await builtPage("derivadas");
      const box = page.querySelector("artifact-matching");
      const rows = box?.querySelector(".matching-items");
      const explanation = box?.querySelector(".question-explanation");
      const { copy } = inLanguage(explanation, "pt");
      const text = (node: Element | null | undefined) =>
        node?.textContent.replace(/\s+/g, " ").trim();

      expect([...(box?.querySelectorAll(".matching-item-text") ?? [])].map(text)).toEqual([
        "x3",
        "5",
      ]);
      expect(explanation?.hasAttribute("hidden")).toBe(true);
      expect(
        rows !== null &&
          rows !== undefined &&
          explanation !== null &&
          explanation !== undefined &&
          (rows.compareDocumentPosition(explanation) & 4) !== 0,
      ).toBe(true);
      expect(text(copy?.querySelector(".question-revealed-heading"))).toBe("Explicação");
      const content = copy?.querySelector(".question-revealed-content");
      expect(text(content?.querySelector("p"))).toBe("Pela regra da potência:");
      expect([...(content?.querySelectorAll("ul > li") ?? [])].map(text)).toEqual([
        "o expoente 3 desce como fator;",
        "uma constante não varia, e sua derivada é 0.",
      ]);
    });

    it("isn't there on a matching written without one", async () => {
      const page = await builtPage("eigenvalues");
      expect(page.querySelector("artifact-matching .question-explanation")).toBeNull();
    });
  });

  describe("an artifact's masthead", () => {
    function masthead(page: Document, lang: "en" | "pt") {
      const { copy, slots, toggles } = inLanguage(page.querySelector("header"), lang);
      const [runningHead, identRow] = copy?.children ?? [];
      return { runningHead: slots(runningHead), identRow: slots(identRow), toggles };
    }

    const backLink = (page: Document) =>
      page.querySelector("header a:not([href^='#'])")?.getAttribute("href");

    it("says a draft is a draft once, on its date line, links back to the drafts page and holds the eye", async () => {
      const draft = await builtPage("integrais");
      expect(masthead(draft, "pt")).toEqual({
        runningHead: ["Pular para o texto", "Rascunhos", "Tema escuro", "1 questão"],
        identRow: ["Cálculo", "Rascunho · criado em 15 out. 2026"],
        toggles: ["Tema escuro"],
      });
      expect(masthead(draft, "en")).toEqual({
        runningHead: ["Skip to the text", "Drafts", "Dark theme", "1 question"],
        identRow: ["Cálculo", "Draft · created 15 Oct 2026"],
        toggles: ["Dark theme"],
      });
      expect(backLink(draft)).toBe("/drafts/");
    });

    it("dates a published artifact by its published date, links back to the Library and holds the eye", async () => {
      const published = await builtPage("derivadas");
      expect(masthead(published, "pt")).toEqual({
        runningHead: ["Pular para o texto", "Biblioteca", "Tema escuro", "2 seções · 5 questões"],
        identRow: ["Cálculo", "Publicado em 30 ago. 2026"],
        toggles: ["Tema escuro"],
      });
      expect(masthead(published, "en")).toEqual({
        runningHead: ["Skip to the text", "Library", "Dark theme", "2 sections · 5 questions"],
        identRow: ["Cálculo", "Published 30 Aug 2026"],
        toggles: ["Dark theme"],
      });
      expect(backLink(published)).toBe("/");
    });

    it("marks a public artifact's page public and holds both the back link and the visitor's line, which a private page lacks", async () => {
      const shared = await builtPage("limites-copia");
      expect(shared.documentElement.hasAttribute("data-public")).toBe(true);
      expect(masthead(shared, "pt")).toEqual({
        runningHead: ["Pular para o texto", "Biblioteca", "Tema escuro", "1 questão"],
        identRow: [
          "Cálculo",
          "Publicado em 11 out. 2026",
          "Suas respostas ficam só nesta página e somem quando você sai.",
        ],
        toggles: ["Tema escuro"],
      });
      expect(masthead(shared, "en").identRow).toEqual([
        "Cálculo",
        "Published 11 Oct 2026",
        "Your answers stay on this page and are gone when you leave.",
      ]);
      expect(backLink(shared)).toBe("/");

      const kept = await builtPage("limites");
      expect(kept.documentElement.hasAttribute("data-public")).toBe(false);
      expect(masthead(kept, "pt").identRow).toEqual(["Cálculo", "Publicado em 14 out. 2026"]);
    });

    it("sends a signed-out owner to the Library from a public page, and reloads a private one", async () => {
      const signInAction = (page: Document) => {
        const action = page.querySelector("[data-notice=signedOut] .state-notice-action");
        return {
          href: action?.getAttribute("href") ?? null,
          pt: action?.querySelector("[data-lang=pt]")?.textContent,
          en: action?.querySelector("[data-lang=en]")?.textContent,
        };
      };
      expect(signInAction(await builtPage("limites-copia"))).toEqual({
        href: "/",
        pt: "Entrar pela Biblioteca",
        en: "Sign in from the Library",
      });
      expect(signInAction(await builtPage("limites"))).toEqual({
        href: null,
        pt: "Recarregue para entrar",
        en: "Reload to sign in",
      });
    });
  });

  describe("the way back from an artifact", () => {
    async function waysBack(slug: string) {
      const page = await builtPage(slug);
      const place = (link: Element) => {
        if (link.closest("header") !== null) return "running head";
        if (link.closest("dialog") !== null) return "contents sheet";
        if (link.closest("nav") !== null) return "contents rail";
        if (link.closest(".page-close") !== null) return "end of the page";
        return "elsewhere";
      };
      const text = (link: Element, lang: "en" | "pt") =>
        inLanguage(link, lang).copy?.textContent.replace(/\s+/g, " ").trim();
      return [...page.querySelectorAll("a[href='/'], a[href='/drafts/']")]
        .filter((link) => link.closest("[data-notice]") === null)
        .map((link) => ({
          place: place(link),
          href: link.getAttribute("href"),
          en: text(link, "en"),
          pt: text(link, "pt"),
        }));
    }

    const toLibrary = { href: "/", en: "Library", pt: "Biblioteca" };
    const toDrafts = { href: "/drafts/", en: "Drafts", pt: "Rascunhos" };

    it("leads where the running head's back link does, from the contents sheet and the rail's contents, and not from the end of the page", async () => {
      const everywhere = (to: typeof toLibrary) =>
        ["running head", "contents rail", "contents sheet"].map((place) => ({ place, ...to }));
      expect(await waysBack("eigenvalues"), "with contents and questions").toEqual(
        everywhere(toLibrary),
      );
      expect(await waysBack("genetica"), "a draft with contents").toEqual(everywhere(toDrafts));
    });

    it("leaves an artifact without contents only the running head's back link, questions or none", async () => {
      const top = { place: "running head", ...toLibrary };
      expect(await waysBack("derivadas"), "with questions").toEqual([top]);
      expect(await waysBack("bases-nitrogenadas"), "without questions").toEqual([top]);
      expect(await waysBack("integrais"), "a draft").toEqual([
        { place: "running head", ...toDrafts },
      ]);
    });

    it("places the folded contents between the lede and the first section", async () => {
      const page = await builtPage("eigenvalues");
      const main = page.querySelector("main#artifact-text");
      const children = [...(main?.children ?? [])];
      const ledeIndex = children.findIndex((child) => child.id === "q-spring-frequency");
      const foldIndex = children.findIndex((child) => child.classList.contains("artifact-fold"));
      const firstHeadingIndex = children.findIndex(
        (child) => child.localName === "h2" && child.id === "special-matrices",
      );
      expect(ledeIndex).toBeGreaterThanOrEqual(0);
      expect(foldIndex).toBeGreaterThan(ledeIndex);
      expect(firstHeadingIndex).toBeGreaterThan(foldIndex);
    });

    it("gives a math heading's contents link a plain-text aria-label", async () => {
      const page = await builtPage("eigenvalues");
      const mathLinks = [
        ...page.querySelectorAll('.artifact-section-link[href*="characteristic"]'),
      ];
      expect(mathLinks.length).toBeGreaterThan(0);
      for (const link of mathLinks) {
        expect(link.getAttribute("aria-label")).toBe("2 The characteristic polynomial p(λ)=λ²");
      }
    });

    it("strips links inside a section heading from its contents title", async () => {
      const page = await builtPage("eigenvalues");
      const linkedHeadingLinks = [
        ...page.querySelectorAll('.artifact-section-link[href="#diagonalization"]'),
      ];
      expect(linkedHeadingLinks.length).toBeGreaterThan(0);
      for (const link of linkedHeadingLinks) {
        expect(link.querySelector(".artifact-section-title a")).toBeNull();
        expect(link.querySelector(".artifact-section-title")?.textContent.trim()).toBe(
          "Diagonalization",
        );
      }
    });
  });

  describe("the viewer of a public artifact's page", () => {
    const ownerMark = { "artifactory-owner": "" };
    const viewerDecidedInHead = (slug: string, storage: Record<string, string> | "blocked") =>
      setInHead(`${slug}/index.html`, "data-viewer", { storage });

    it("is the owner on a device with the owner mark, and a visitor without it or without storage", async () => {
      expect(await viewerDecidedInHead("limites-copia", ownerMark)).toBe("owner");
      expect(await viewerDecidedInHead("limites-copia", {})).toBe("visitor");
      expect(await viewerDecidedInHead("limites-copia", "blocked")).toBe("visitor");
    });

    it("isn't decided on a private artifact's page", async () => {
      expect(await viewerDecidedInHead("limites", ownerMark)).toBeNull();
      expect(await viewerDecidedInHead("limites", {})).toBeNull();
    });
  });

  describe("the theme this device chose", () => {
    const pages = ["index.html", "drafts/index.html", "derivadas/index.html", "404.html"];

    // The device shows the other theme, because a choice equal to the device is forgotten.
    const themeAppliedInHead = (file: string, chosen: "light" | "dark") =>
      setInHead(file, "data-theme", {
        prefersColorScheme: chosen === "dark" ? "light" : "dark",
        storage: { "artifactory-theme": chosen },
      });

    it("applies in the head of the Library, the drafts page, an artifact and the 404", async () => {
      for (const page of pages) {
        expect(await themeAppliedInHead(page, "dark"), page).toBe("dark");
        expect(await themeAppliedInHead(page, "light"), page).toBe("light");
      }
    });
  });

  describe("the 404", () => {
    const notFound = async () =>
      new new Window().DOMParser().parseFromString(
        await readFile(join(repo.root, "dist/404.html"), "utf8"),
        "text/html",
      ) as unknown as Document;

    it("leads back to the Library from its running head over a heading that says the page wasn't found, in English and in Portuguese, with no eye", async () => {
      const page = await notFound();
      const read = (lang: "en" | "pt") => {
        const { copy, toggles } = inLanguage(page.body, lang);
        const text = (element: Element | null | undefined) =>
          element?.textContent.replace(/\s+/g, " ").trim();
        return {
          wayBack: [...(copy?.querySelectorAll("header a") ?? [])].map((link) => ({
            href: link.getAttribute("href"),
            text: text(link),
          })),
          headings: [...(copy?.querySelectorAll("h1, h2, h3") ?? [])].map(text),
          main: [...(copy?.querySelectorAll("main > *") ?? [])].map(text),
          toggles,
        };
      };
      expect(read("en")).toEqual({
        wayBack: [{ href: "/", text: "Library" }],
        headings: ["Page not found"],
        main: ["Page not found"],
        toggles: [],
      });
      expect(read("pt")).toEqual({
        wayBack: [{ href: "/", text: "Biblioteca" }],
        headings: ["Página não encontrada"],
        main: ["Página não encontrada"],
        toggles: [],
      });
    });

    it("is in Portuguese before the first paint on a browser that prefers it, and in English otherwise", async () => {
      const langInHead = (languages: string[]) =>
        setInHead("404.html", "lang", { languages, storage: {} });
      expect(await langInHead(["pt-BR", "en"])).toBe("pt-BR");
      expect(await langInHead(["fr-FR", "pt-PT", "en"])).toBe("pt-BR");
      expect(await langInHead(["en-GB", "pt-BR"])).toBe("en");
      expect(await langInHead(["fr-FR"])).toBe("en");
    });

    it("declares the frame's faces as its only fonts, and none of the body, math or code", async () => {
      const page = await notFound();
      const styles = [...page.querySelectorAll("style")].map((style) => style.textContent);
      const linked = [...page.querySelectorAll('link[rel="stylesheet"]')];
      const faces = styles
        .join("\n")
        .match(/@font-face\s*\{[^}]*\}/g)
        ?.map((face) => /font-family:\s*"?([^";]+)/.exec(face)?.[1]);
      expect(linked).toEqual([]);
      expect(new Set(faces)).toEqual(new Set(["Archivo Variable"]));
      expect(styles.join("\n")).toContain("url(/_astro/archivo-latin-wdth-normal.");
    });
  });

  describe("the fonts of a page's first screen", () => {
    const expectedPreloads: [page: string, fonts: string[]][] = [
      ["index.html", ["/_astro/archivo-latin-wdth-normal"]],
      ["drafts/index.html", ["/_astro/archivo-latin-wdth-normal"]],
      [
        "derivadas/index.html",
        ["/_astro/archivo-latin-wdth-normal", "/_astro/stix-two-text-latin-wght-normal"],
      ],
      ["404.html", []],
    ];

    it("are preloaded only where used, as the files each page's stylesheets name", async () => {
      for (const [page, expected] of expectedPreloads) {
        const html = await readFile(join(repo.root, "dist", page), "utf8");
        const { head } = new new Window().DOMParser().parseFromString(
          html,
          "text/html",
        ) as unknown as Document;
        const preloads = [...head.querySelectorAll('link[rel="preload"]')];
        const hrefs = preloads.map((link) => link.getAttribute("href") ?? "");
        expect(
          hrefs.map((href) => href.replace(/\.[\w-]+\.woff2$/, "")),
          page,
        ).toEqual(expected);
        for (const link of preloads) {
          expect(link.getAttribute("as"), page).toBe("font");
          expect(link.getAttribute("type"), page).toBe("font/woff2");
          expect(link.hasAttribute("crossorigin"), page).toBe(true);
        }
        const stylesheets = await Promise.all(
          [...head.querySelectorAll('link[rel="stylesheet"]')].map((link) =>
            readFile(join(repo.root, "dist", link.getAttribute("href") ?? ""), "utf8"),
          ),
        );
        for (const href of hrefs) {
          expect(stylesheets.join("\n"), `${page} ${href}`).toContain(`url(${href})`);
        }
      }
    });
  });

  describe("the question manifest", () => {
    it("writes every artifact's questions, with drafts included, into the question manifest", () => {
      const questionsByArtifact = Object.fromEntries(
        Object.entries(manifest).map(([artifactId, { questions }]) => [artifactId, questions]),
      );
      expect(questionsByArtifact).toEqual({
        d3r1v4d4: [
          { id: "regra-da-potencia", kind: "single-choice", key: 2 },
          { id: "por-que-2x", kind: "open-question" },
          { id: "derivada-em-3", kind: "numeric", key: { value: "6" } },
          { id: "derivada-de-x3", kind: "single-choice", key: 2 },
          { id: "derivada-de-constante", kind: "single-choice", key: 1 },
        ],
        "1nt3gr41": [{ id: "regra-da-potencia", kind: "single-choice", key: 1 }],
        b4s3sn1t: [],
        l1m1t3s1: [{ id: "limite-de-1-sobre-x", kind: "single-choice", key: 1 }],
        l1m1t3s2: [{ id: "limite-de-1-sobre-x", kind: "single-choice", key: 1 }],
        l1m1t3s3: [],
        "4c1d0sb4": [],
        e1g3nv4l: [
          {
            id: "spring-frequency",
            kind: "numeric",
            key: { value: "10", tolerance: 0.05 },
          },
          { id: "identity-matrix", kind: "single-choice", key: 1 },
          { id: "zero-matrix", kind: "single-choice", key: 2 },
          { id: "rotation-matrix", kind: "single-choice", key: 4 },
          { id: "identity-eigenvalue", kind: "single-choice", key: 1 },
        ],
        g3n3t1c4: [],
      });
    });

    it("writes into each page the content hash the question manifest has for its artifact", async () => {
      for (const slug of [
        "derivadas",
        "bases-nitrogenadas",
        "limites",
        "limites-copia",
        "limites-revisado",
        "teoria-acido-base",
        "eigenvalues",
        "genetica",
        "integrais",
      ]) {
        const page = await readFile(join(repo.root, `dist/${slug}/index.html`), "utf8");
        const html = /<html[^>]*>/.exec(page)?.[0] ?? "";
        const artifactId = /data-artifact-id="([^"]+)"/.exec(html)?.[1] ?? "";
        const contentHash = /data-content-hash="([^"]+)"/.exec(html)?.[1];
        expect(contentHash).toMatch(/^\S+$/);
        expect(contentHash).toBe(manifest[artifactId]?.contentHash);
      }
    });

    it("derives the content hash from the rendered content, so one changed word changes it and making an artifact public doesn't", () => {
      const hashOf = (artifactId: string) => manifest[artifactId]?.contentHash;
      expect(hashOf("l1m1t3s2")).toBe(hashOf("l1m1t3s1"));
      expect(hashOf("l1m1t3s3")).not.toBe(hashOf("l1m1t3s1"));
    });
  });

  it("keeps every page out of search with one header rule on every path, and lets crawlers see it", async () => {
    expect(await readFile(join(repo.root, "dist/_headers"), "utf8")).toBe(
      "/*\n  X-Robots-Tag: noindex\n",
    );
    expect(existsSync(join(repo.root, "dist/robots.txt"))).toBe(false);
  });

  describe("the public paths manifest", () => {
    it("opens the public artifact's slug and former slug, with and without the slash, and the shared assets", async () => {
      const publicPaths = JSON.parse(
        await readFile(join(repo.root, "dist-worker/public-paths.json"), "utf8"),
      ) as unknown;
      expect(publicPaths).toEqual([
        "/_astro/*",
        "/favicon.svg",
        "/limites-antigo",
        "/limites-antigo/",
        "/limites-copia",
        "/limites-copia/",
      ]);
    });
  });
});
