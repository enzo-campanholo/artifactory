import { keptSummariesKey } from "@artifactory/design-system/kept-library";
import { keptAttempts } from "@artifactory/design-system/kept-state";
import { memoryLibraryTransport } from "@artifactory/design-system/library-statuses";
import { startLibraryPage } from "@artifactory/design-system/library-start";
import { afterEach, expect, test, vi } from "vitest";
import {
  artifactId,
  checked,
  earlierAttempt,
  keptFromAnEarlierLoad,
  openArtifactPage,
  savedAttempts,
  seededTransport,
} from "./seeded-page.ts";

const ownerMark = "artifactory-owner";
const marked = () => localStorage.getItem(ownerMark) !== null;

afterEach(() => {
  localStorage.clear();
});

test("a visitor's page on the deployed build runs on throwaway state: its answers never reach the server, it neither starts from nor keeps the device copy, and it leaves no owner mark", async () => {
  await keptFromAnEarlierLoad([earlierAttempt]);
  localStorage.removeItem(ownerMark);
  const server = seededTransport([earlierAttempt]);

  const page = openArtifactPage({ deployed: true, viewer: "visitor" }, server);
  expect(page.answers.get("river")).toBeUndefined();
  await checked(page);
  await page.answers.save("capital", 2, "right");

  expect(page.answers.get("capital")?.status).toBe("saved");
  expect(page.answers.get("river")).toBeUndefined();
  expect(await savedAttempts(server)).toEqual([earlierAttempt]);
  expect(keptAttempts(artifactId)).toEqual([earlierAttempt]);
  expect(marked()).toBe(false);
});

test.each([
  ["the owner's page", "owner"],
  ["a private artifact's page, which has no viewer,", undefined],
] as const)(
  "%s on the deployed build starts from the device copy and saves through the server",
  async (_, viewer) => {
    await keptFromAnEarlierLoad([earlierAttempt]);
    const server = seededTransport([earlierAttempt]);

    const page = openArtifactPage({ deployed: true, viewer }, server);
    expect(page.answers.get("river")).toEqual({ response: 3, mark: "wrong", status: "saved" });
    await checked(page);
    await page.answers.save("capital", 2, "right");

    const [attempt] = await savedAttempts(server);
    expect(attempt?.answers).toMatchObject([
      { questionId: "river", response: 3, mark: "wrong" },
      { questionId: "capital", response: 2, mark: "right" },
    ]);
  },
);

test.each([
  ["the owner's", "owner"],
  ["a visitor's", "visitor"],
  ["a private artifact's", undefined],
] as const)("outside the deployed build, %s page runs on throwaway state", async (_, viewer) => {
  await keptFromAnEarlierLoad([earlierAttempt]);
  const server = seededTransport([earlierAttempt]);

  const page = openArtifactPage({ deployed: false, viewer }, server);
  expect(page.answers.get("river")).toBeUndefined();
  await checked(page);
  await page.answers.save("capital", 2, "right");

  expect(page.answers.get("capital")?.status).toBe("saved");
  expect(page.answers.get("river")).toBeUndefined();
  expect(await savedAttempts(server)).toEqual([earlierAttempt]);
  expect(keptAttempts(artifactId)).toEqual([earlierAttempt]);
});

test("outside the deployed build, the Library runs on throwaway state: it shows no status from the server, keeps nothing and leaves no owner mark", async () => {
  const buildId = "5b7e2c90-1f4a-4d38-a6e1-0c9d8b7a6f52";
  const server = memoryLibraryTransport({
    buildId,
    summaries: {
      [artifactId]: {
        marks: { river: "wrong" },
        progress: { answered: 1, total: 3 },
        score: 0,
        finished: false,
      },
    },
  });

  const statuses = startLibraryPage({ deployed: false, buildId }, server);
  await vi.waitFor(() => {
    expect(statuses.loaded).toBe(true);
  });

  expect(statuses.summary(artifactId)).toBeUndefined();
  expect(localStorage.getItem(keptSummariesKey)).toBeNull();
  expect(marked()).toBe(false);
});
