import "@artifactory/design-system/state-notices";
import { keptSummariesKey } from "@artifactory/design-system/kept-library";
import { keptAttempts, keptTransport } from "@artifactory/design-system/kept-state";
import {
  memoryLibraryTransport,
  startLibraryStatuses,
  type LibraryStatuses,
} from "@artifactory/design-system/library-statuses";
import { showRowStatuses } from "@artifactory/design-system/library-row-statuses";
import { startLibraryPage } from "@artifactory/design-system/library-start";
import paintFromKeptCopy from "@artifactory/design-system/library-row-statuses-paint?raw";
import type { SavedAttempt } from "@artifactory/design-system/saved-state";
import type { Summary } from "@artifactory/design-system/scoring";
import type { Window as HappyWindow } from "happy-dom";
import { memoryTransport } from "@artifactory/design-system/state";
import { afterEach, expect, test, vi } from "vitest";

const buildId = "5b7e2c90-1f4a-4d38-a6e1-0c9d8b7a6f52";

const inProgress = {
  marks: { capital: "right" as const },
  progress: { answered: 1, total: 3 },
  score: 1,
  finished: false,
};

const orbitsAttempt = {
  id: "orbits-attempt",
  startedAt: "2026-10-01T10:00:00.000Z",
  answers: [
    { questionId: "capital", response: 2, mark: "right", answeredAt: "2026-10-01T10:00:00.000Z" },
  ],
} satisfies SavedAttempt;

function libraryTransport() {
  return memoryLibraryTransport({ buildId, summaries: { orbits01: inProgress } });
}

afterEach(() => {
  document.body.innerHTML = "";
  localStorage.clear();
  vi.restoreAllMocks();
});

function mountLibraryNotices() {
  const template = document.createElement("template");
  template.innerHTML = `
    <artifact-state-notices class="state-notices" role="status">
      <p class="state-notice" data-notice="loadFailed" hidden>
        <span data-lang="en">Couldn't load your progress</span><span class="state-notice-separator">&nbsp;·</span> <button type="button" class="state-notice-action" data-action="retry"><span data-lang="en">Try again</span></button>
      </p>
      <p class="state-notice" data-notice="signedOut" hidden>
        <span data-lang="en">Signed out</span><span class="state-notice-separator">&nbsp;·</span> <button type="button" class="state-notice-action" data-action="reload"><span data-lang="en">Reload to sign in</span></button>
      </p>
      <p class="state-notice" data-notice="libraryUpdated" hidden>
        <span data-lang="en">Library updated</span><span class="state-notice-separator">&nbsp;·</span> <button type="button" class="state-notice-action" data-action="reload"><span data-lang="en">Reload</span></button>
      </p>
    </artifact-state-notices>
    <main class="page"></main>`;
  document.body.append(template.content);
  const retry = document.querySelector("[data-action=retry]");
  if (!(retry instanceof HTMLButtonElement)) throw new Error("no Try again");
  return { retry };
}

const shownNotices = () =>
  [...document.querySelectorAll<HTMLElement>("[data-notice]")]
    .filter((paragraph) => !paragraph.hidden)
    .map((paragraph) => paragraph.textContent.replace(/\s+/g, " ").trim());

async function loaded(statuses: LibraryStatuses) {
  await vi.waitFor(() => {
    expect(statuses.loaded).toBe(true);
  });
}

test("statuses load each artifact's summary, and an artifact without one has no status", async () => {
  const statuses = startLibraryStatuses({ buildId, transport: libraryTransport() });

  expect(statuses.summary("orbits01")).toBeUndefined();
  await loaded(statuses);
  expect(statuses.summary("orbits01")).toEqual(inProgress);
  expect(statuses.summary("newton02")).toBeUndefined();
  expect(statuses.notices).toEqual({ loadFailed: false, signedOut: false, libraryUpdated: false });
});

test.each(["focus", "online"])(
  "a failed load shows a notice, and the statuses retry it on %s",
  async (event) => {
    const transport = libraryTransport();
    transport.forced.add("load fails");

    const statuses = startLibraryStatuses({ buildId, transport });

    await vi.waitFor(() => {
      expect(statuses.notices.loadFailed).toBe(true);
    });
    transport.forced.delete("load fails");
    window.dispatchEvent(new Event(event));
    await loaded(statuses);
    expect(statuses.notices.loadFailed).toBe(false);
    expect(statuses.summary("orbits01")).toEqual(inProgress);
  },
);

test("signing out shows a notice and stops loading", async () => {
  const transport = libraryTransport();
  transport.forced.add("signed out");

  const statuses = startLibraryStatuses({ buildId, transport });

  await vi.waitFor(() => {
    expect(statuses.notices.signedOut).toBe(true);
  });
  transport.forced.delete("signed out");
  window.dispatchEvent(new Event("online"));
  document.dispatchEvent(new Event("visibilitychange"));
  await new Promise((resolve) => setTimeout(resolve, 10));
  expect(statuses.loaded).toBe(false);
});

test("a sign-out after a failed load shows only the signed-out notice", async () => {
  const transport = libraryTransport();
  transport.forced.add("load fails");
  const statuses = startLibraryStatuses({ buildId, transport });
  await vi.waitFor(() => {
    expect(statuses.notices.loadFailed).toBe(true);
  });
  transport.forced.add("signed out");

  document.dispatchEvent(new Event("visibilitychange"));

  await vi.waitFor(() => {
    expect(statuses.notices).toEqual({ loadFailed: false, signedOut: true, libraryUpdated: false });
  });
});

test("the statuses a load returns are kept on the device, and a sign-out forgets them with every artifact's answers", async () => {
  const transport = libraryTransport();
  await keptTransport(memoryTransport({ contentHash: "orbits", attempts: [orbitsAttempt] })).load(
    "orbits01",
  );
  const statuses = startLibraryPage({ deployed: true, buildId }, transport);

  await loaded(statuses);
  expect(JSON.parse(localStorage.getItem(keptSummariesKey) ?? "null")).toEqual({
    orbits01: inProgress,
  });
  transport.forced.add("signed out");
  document.dispatchEvent(new Event("visibilitychange"));
  await vi.waitFor(() => {
    expect(statuses.notices.signedOut).toBe(true);
  });
  expect(localStorage.getItem(keptSummariesKey)).toBeNull();
  expect(keptAttempts("orbits01")).toEqual([]);
});

test("statuses still load when the device can't keep them", async () => {
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new DOMException("The quota has been exceeded.", "QuotaExceededError");
  });

  const statuses = startLibraryPage({ deployed: true, buildId }, libraryTransport());

  await loaded(statuses);
  expect(statuses.summary("orbits01")).toEqual(inProgress);
});

test("a failed load shows 'Couldn't load your progress · Try again' in the band, and Try again loads the statuses and moves focus to the page", async () => {
  const transport = libraryTransport();
  transport.forced.add("load fails");
  const statuses = startLibraryStatuses({ buildId, transport });
  const { retry } = mountLibraryNotices();
  await vi.waitFor(() => {
    expect(shownNotices()).toEqual(["Couldn't load your progress · Try again"]);
  });
  transport.forced.delete("load fails");
  retry.focus();

  retry.click();

  expect(retry.getAttribute("aria-disabled")).toBe("true");
  await loaded(statuses);
  expect(shownNotices()).toEqual([]);
  expect(retry.hasAttribute("aria-disabled")).toBe(false);
  expect(document.activeElement).toBe(document.querySelector("main.page"));
});

test("a newer build of the Library shows a notice", async () => {
  const transport = libraryTransport();
  transport.forced.add("library updated");

  const statuses = startLibraryStatuses({ buildId, transport });

  await loaded(statuses);
  expect(statuses.notices.libraryUpdated).toBe(true);
  expect(statuses.summary("orbits01")).toEqual(inProgress);
});

test.each([
  ["returning to the tab", () => document.dispatchEvent(new Event("visibilitychange"))],
  [
    "coming back from the back/forward cache",
    () => window.dispatchEvent(Object.assign(new Event("pageshow"), { persisted: true })),
  ],
])("%s reloads the statuses", async (_, comeBack) => {
  const transport = libraryTransport();
  const statuses = startLibraryStatuses({ buildId, transport });
  await loaded(statuses);
  const finished = {
    marks: { capital: "right" as const, river: "wrong" as const, bridge: "right" as const },
    progress: { answered: 3, total: 3 },
    score: 2,
    finished: true,
  };
  transport.summaries.orbits01 = finished;

  comeBack();

  await vi.waitFor(() => {
    expect(statuses.summary("orbits01")).toEqual(finished);
  });
});

test("returning to the Library while the statuses are loading asks the transport for them once", async () => {
  const transport = libraryTransport();
  let loads = 0;
  const statuses = startLibraryStatuses({
    buildId,
    transport: {
      load() {
        loads += 1;
        return transport.load();
      },
    },
  });
  await loaded(statuses);
  const reloaded = new Promise<void>((resolve) => {
    const stop = statuses.subscribe(() => {
      stop();
      resolve();
    });
  });

  document.dispatchEvent(new Event("visibilitychange"));
  document.dispatchEvent(new Event("visibilitychange"));
  window.dispatchEvent(Object.assign(new Event("pageshow"), { persisted: true }));
  await reloaded;
  document.dispatchEvent(new Event("visibilitychange"));

  expect(loads).toBe(3);
});

test("a failed reload keeps the statuses already shown, without a notice", async () => {
  const transport = libraryTransport();
  const statuses = startLibraryStatuses({ buildId, transport });
  await loaded(statuses);
  transport.forced.add("load fails");
  const reloaded = new Promise<void>((resolve) => {
    const stop = statuses.subscribe(() => {
      stop();
      resolve();
    });
  });

  document.dispatchEvent(new Event("visibilitychange"));

  await reloaded;
  expect(statuses.summary("orbits01")).toEqual(inProgress);
  expect(statuses.notices.loadFailed).toBe(false);
});

const finishedOrbits = {
  marks: { capital: "right" as const, river: "wrong" as const, bridge: "right" as const },
  progress: { answered: 3, total: 3 },
  score: 2,
  finished: true,
};

const unanswered = { marks: {}, progress: { answered: 0, total: 4 }, score: 0, finished: false };

const nearlyDone = {
  marks: { capital: "right" as const, river: "wrong" as const },
  progress: { answered: 2, total: 3 },
  score: 1,
  finished: false,
};

// The rows LibraryLayout writes for every artifact; the second is public.
function mountLibraryRows() {
  const template = document.createElement("template");
  template.innerHTML = `
    <div class="library-in-progress"></div>
    <ol class="library-index">
      <li class="library-index-row" data-artifact-id="orbits01" data-subject="Física" data-subject-lang="pt-BR"><a class="library-index-title" href="/orbits/" lang="pt-BR">Órbitas</a><p class="library-index-meta"><time datetime="2026-10-14">14 Oct 2026</time></p></li>
      <li class="library-index-row" data-artifact-id="newton02" data-subject="Physics" data-subject-lang="en"><a class="library-index-title" href="/newton/" lang="en">Newton</a><p class="library-index-meta"><time datetime="2026-10-13">13 Oct 2026</time><strong class="library-public">Public</strong></p></li>
      <li class="library-index-row" data-artifact-id="krebs003" data-subject="Physics" data-subject-lang="en"><a class="library-index-title" href="/krebs/" lang="en">Krebs</a><p class="library-index-meta"><time datetime="2026-10-12">12 Oct 2026</time></p></li>
    </ol>`;
  document.body.append(template.content);
}

const rowStatuses = () =>
  [...document.querySelectorAll<HTMLElement>(".library-index-row")].map((row) => [
    row.dataset.artifactId,
    row.querySelector(".library-index-status")?.textContent,
  ]);

const inProgressRows = () =>
  [...document.querySelectorAll(".library-in-progress li")].map((row) => ({
    heading: row.closest("section")?.querySelector("h2")?.textContent,
    title: row.querySelector("a")?.textContent,
    href: row.querySelector("a")?.getAttribute("href"),
    lang: row.querySelector("a")?.getAttribute("lang"),
    meta: [...(row.querySelector(".library-meta")?.children ?? [])].map((item) => [
      item.textContent,
      item.getAttribute("lang"),
    ]),
    status: row.querySelector(".library-status")?.textContent,
  }));

test("each row shows its latest attempt's status: finished, how many are answered, or nothing before the first answer", async () => {
  const transport = memoryLibraryTransport({
    buildId,
    summaries: { orbits01: finishedOrbits, newton02: inProgress, krebs003: unanswered },
  });
  const statuses = startLibraryStatuses({ buildId, transport });
  mountLibraryRows();

  showRowStatuses(statuses);

  await vi.waitFor(() => {
    expect(rowStatuses()).toEqual([
      ["orbits01", "Finished"],
      ["newton02", "1 of 3"],
      ["krebs003", undefined],
    ]);
  });
});

test("In progress lists every artifact whose latest attempt is under way, in the list's order, with its subject, date and status", async () => {
  const transport = memoryLibraryTransport({
    buildId,
    summaries: { krebs003: nearlyDone, orbits01: inProgress, newton02: finishedOrbits },
  });
  const statuses = startLibraryStatuses({ buildId, transport });
  mountLibraryRows();

  showRowStatuses(statuses);

  await vi.waitFor(() => {
    expect(inProgressRows()).toEqual([
      {
        heading: "In progress",
        title: "Órbitas",
        href: "/orbits/",
        lang: "pt-BR",
        meta: [
          ["Física", "pt-BR"],
          ["14 Oct 2026", null],
        ],
        status: "1 of 3 answered",
      },
      {
        heading: "In progress",
        title: "Krebs",
        href: "/krebs/",
        lang: "en",
        meta: [
          ["Physics", "en"],
          ["12 Oct 2026", null],
        ],
        status: "2 of 3 answered",
      },
    ]);
  });
});

test("a public artifact in progress says Public after its date there too", async () => {
  const transport = memoryLibraryTransport({ buildId, summaries: { newton02: inProgress } });
  const statuses = startLibraryStatuses({ buildId, transport });
  mountLibraryRows();

  showRowStatuses(statuses);

  await vi.waitFor(() => {
    expect(inProgressRows().map(({ meta }) => meta)).toEqual([
      [
        ["Physics", "en"],
        ["13 Oct 2026", null],
        ["Public", null],
      ],
    ]);
  });
});

test.each([
  {
    nothing: "every attempt is finished or unanswered",
    summaries: { orbits01: finishedOrbits, krebs003: unanswered },
  },
  { nothing: "no artifact has an attempt", summaries: {} },
])("In progress isn't there when $nothing", async ({ summaries }) => {
  const statuses = startLibraryStatuses({
    buildId,
    transport: memoryLibraryTransport({ buildId, summaries }),
  });
  mountLibraryRows();

  showRowStatuses(statuses);

  await loaded(statuses);
  expect(document.querySelector(".library-in-progress")?.childNodes).toHaveLength(0);
});

test("a row's status and its place in progress go when a load reports no answers in its latest attempt", async () => {
  const transport = libraryTransport();
  const statuses = startLibraryStatuses({ buildId, transport });
  mountLibraryRows();
  showRowStatuses(statuses);
  await vi.waitFor(() => {
    expect(rowStatuses()[0]).toEqual(["orbits01", "1 of 3"]);
  });
  expect(inProgressRows()).toHaveLength(1);
  transport.summaries.orbits01 = unanswered;

  document.dispatchEvent(new Event("visibilitychange"));

  await vi.waitFor(() => {
    expect(document.querySelector(".library-index-status")).toBeNull();
  });
  expect(document.querySelector(".library-in-progress")?.childNodes).toHaveLength(0);
});

test.each(["load fails", "signed out"] as const)(
  "a reload that comes back %s leaves the statuses and In progress as they were",
  async (outcome) => {
    const transport = libraryTransport();
    const statuses = startLibraryStatuses({ buildId, transport });
    mountLibraryRows();
    showRowStatuses(statuses);
    await loaded(statuses);
    const shown = pageMarkup();
    transport.summaries.orbits01 = finishedOrbits;
    transport.forced.add(outcome);
    const reloaded = new Promise<void>((resolve) => {
      const stop = statuses.subscribe(() => {
        stop();
        resolve();
      });
    });

    document.dispatchEvent(new Event("visibilitychange"));

    await reloaded;
    expect(pageMarkup()).toBe(shown);
  },
);

const keptStatuses = { orbits01: finishedOrbits, newton02: inProgress, krebs003: unanswered };

const pageFromKeptStatuses =
  '<div class="library-in-progress"><section class="library-part"><h2 class="library-label">In progress</h2><ol class="library-list">' +
  '<li class="library-row" data-artifact-id="newton02" data-subject="Physics"><a class="library-title" href="/newton/" lang="en">Newton</a><p class="library-meta"><span lang="en">Physics</span><time datetime="2026-10-13">13 Oct 2026</time><strong class="library-public">Public</strong></p><p class="library-status">1 of 3 answered</p></li>' +
  "</ol></section></div>" +
  '<li class="library-index-row" data-artifact-id="orbits01" data-subject="Física" data-subject-lang="pt-BR"><a class="library-index-title" href="/orbits/" lang="pt-BR">Órbitas</a><p class="library-index-meta"><span class="library-index-status">Finished</span><time datetime="2026-10-14">14 Oct 2026</time></p></li>' +
  '<li class="library-index-row" data-artifact-id="newton02" data-subject="Physics" data-subject-lang="en"><a class="library-index-title" href="/newton/" lang="en">Newton</a><p class="library-index-meta"><span class="library-index-status">1 of 3</span><time datetime="2026-10-13">13 Oct 2026</time><strong class="library-public">Public</strong></p></li>' +
  '<li class="library-index-row" data-artifact-id="krebs003" data-subject="Physics" data-subject-lang="en"><a class="library-index-title" href="/krebs/" lang="en">Krebs</a><p class="library-index-meta"><time datetime="2026-10-12">12 Oct 2026</time></p></li>';

function openLibraryBeforeLoad(summaries: Record<string, Summary>) {
  const transport = memoryLibraryTransport({ buildId, summaries });
  let release!: () => void;
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  const statuses = startLibraryStatuses({
    buildId,
    transport: { load: () => released.then(() => transport.load()) },
  });
  mountLibraryRows();
  return { statuses, release };
}

// Runs the inline script LibraryLayout writes right after the list, as the page does.
function paintedFromKeptCopy(kept: string | null) {
  if (kept !== null) localStorage.setItem(keptSummariesKey, kept);
  (window as unknown as HappyWindow).happyDOM.settings.enableJavaScriptEvaluation = true;
  const script = document.createElement("script");
  script.dataset.keptSummariesKey = keptSummariesKey;
  script.textContent = paintFromKeptCopy;
  document.body.append(script);
}

const pageMarkup = () =>
  (document.querySelector(".library-in-progress")?.outerHTML ?? "") +
  [...document.querySelectorAll(".library-index-row")].map((row) => row.outerHTML).join("");

const paintedNodes = () =>
  [...document.querySelectorAll(".library-index-status, .library-in-progress li")].flatMap(
    (painted) => [painted, painted.firstChild],
  );

test("this device's copy paints the statuses and In progress before the load, and a load that agrees leaves them as they are", async () => {
  const { statuses, release } = openLibraryBeforeLoad(keptStatuses);

  paintedFromKeptCopy(JSON.stringify(keptStatuses));
  const painted = paintedNodes();

  expect(pageMarkup()).toBe(pageFromKeptStatuses);
  showRowStatuses(statuses);
  release();
  await loaded(statuses);
  expect(pageMarkup()).toBe(pageFromKeptStatuses);
  const shown = paintedNodes();
  expect(shown).toHaveLength(painted.length);
  expect(shown.every((node, index) => node === painted[index])).toBe(true);
});

test("the store paints the same page from the same statuses", async () => {
  const { statuses, release } = openLibraryBeforeLoad(keptStatuses);

  showRowStatuses(statuses);
  release();

  await loaded(statuses);
  expect(pageMarkup()).toBe(pageFromKeptStatuses);
});

test("a load that differs from this device's copy corrects the painted statuses and In progress", async () => {
  const { statuses, release } = openLibraryBeforeLoad({
    orbits01: inProgress,
    krebs003: finishedOrbits,
  });
  paintedFromKeptCopy(JSON.stringify(keptStatuses));
  expect(pageMarkup()).toBe(pageFromKeptStatuses);

  showRowStatuses(statuses);
  release();

  await loaded(statuses);
  expect(rowStatuses()).toEqual([
    ["orbits01", "1 of 3"],
    ["newton02", undefined],
    ["krebs003", "Finished"],
  ]);
  expect(inProgressRows().map(({ title }) => title)).toEqual(["Órbitas"]);
});

test.each([
  { copy: "no copy", kept: null },
  { copy: "a copy that can't be read", kept: "{not json" },
  { copy: "a copy that isn't an object", kept: "[1]" },
  {
    copy: "a copy with progress that isn't numbers",
    kept: '{"orbits01":{"progress":{"answered":"1","total":3}}}',
  },
])("$copy paints no statuses, and the load fills them in", async ({ kept }) => {
  const { statuses, release } = openLibraryBeforeLoad(keptStatuses);

  paintedFromKeptCopy(kept);

  expect(document.querySelector(".library-index-status")).toBeNull();
  expect(document.querySelector(".library-in-progress")?.childNodes).toHaveLength(0);
  showRowStatuses(statuses);
  release();
  await loaded(statuses);
  expect(pageMarkup()).toBe(pageFromKeptStatuses);
});

test.each([
  {
    load: "another row's status changes",
    summaries: { orbits01: nearlyDone, newton02: inProgress },
    statuses: ["2 of 3 answered", "1 of 3 answered"],
  },
  {
    load: "another row leaves In progress",
    summaries: { orbits01: finishedOrbits, newton02: inProgress },
    statuses: ["1 of 3 answered"],
  },
  {
    load: "another row joins In progress",
    summaries: { orbits01: inProgress, newton02: inProgress, krebs003: nearlyDone },
    statuses: ["1 of 3 answered", "1 of 3 answered", "2 of 3 answered"],
  },
  {
    load: "the focused row's own status changes",
    summaries: { orbits01: inProgress, newton02: nearlyDone },
    statuses: ["1 of 3 answered", "2 of 3 answered"],
  },
])(
  "an In progress link focused before the load keeps focus when $load",
  async ({ summaries, statuses: shown }) => {
    const kept = { orbits01: inProgress, newton02: inProgress };
    const { statuses, release } = openLibraryBeforeLoad(summaries);
    paintedFromKeptCopy(JSON.stringify(kept));
    const focused = document.querySelector<HTMLAnchorElement>(
      '.library-in-progress a[href="/newton/"]',
    );
    focused?.focus();
    expect(document.activeElement).toBe(focused);

    showRowStatuses(statuses);
    release();

    await loaded(statuses);
    expect(inProgressRows().map(({ status }) => status)).toEqual(shown);
    expect(focused?.isConnected).toBe(true);
    expect(document.activeElement).toBe(focused);
  },
);
