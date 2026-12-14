import { addToAttempts, type SavedAnswer, type SavedAttempt } from "./saved-state.ts";
import type { LibraryTransport, Transport } from "./transport.ts";

// The prefix is reserved for kept state, which signing out clears.
const keptPrefix = "artifactory:";
const keptAttemptsKey = (artifactId: string) => `${keptPrefix}artifact-state:${artifactId}`;
export const keptSummariesKey = `${keptPrefix}library-summaries`;

// Outside the kept state's prefix, so signing out keeps it: an expired session on a device the owner
// studied on must show the sign-in notice, never a visitor's page.
export const ownerMarkKey = "artifactory-owner";

function markOwner() {
  try {
    localStorage.setItem(ownerMarkKey, "");
  } catch {
    // Storage can be blocked or full. A public page then shows this device the visitor's form.
  }
}

function keeping(write: () => void) {
  try {
    write();
  } catch {
    // Storage can be full or turned off, and then nothing is kept: an artifact page starts from no
    // answers, and the Library paints its statuses after the load.
  }
}

function forgetKeptState() {
  keeping(() => {
    const keys = Array.from({ length: localStorage.length }, (_, index) => localStorage.key(index));
    for (const key of keys) if (key?.startsWith(keptPrefix)) localStorage.removeItem(key);
  });
}

export function keptAttempts(artifactId: string): SavedAttempt[] {
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(keptAttemptsKey(artifactId)) ?? "[]");
    return Array.isArray(kept) ? (kept as SavedAttempt[]) : [];
  } catch {
    return [];
  }
}

function keepAttempts(artifactId: string, attempts: SavedAttempt[]) {
  keeping(() => {
    localStorage.setItem(keptAttemptsKey(artifactId), JSON.stringify(attempts));
  });
}

interface LoadOnItsWay {
  artifactId: string;
  savedSince: { attemptId: string; saved: SavedAnswer }[];
  signedOutSince: boolean;
}

export function keptTransport(transport: Transport): Transport {
  // A load's attempts were read when it set out, so the answers saved while it was on its way go
  // back into what it keeps. It stays on its way until it has kept them, since a save that lands in
  // between would otherwise go unrecorded and be overwritten.
  const loadsOnTheirWay = new Set<LoadOnItsWay>();
  // A sign-out forgets the kept state, and a load that set out before it must not bring any back.
  function forgetEverything() {
    forgetKeptState();
    for (const onItsWay of loadsOnTheirWay) onItsWay.signedOutSince = true;
  }
  return {
    async load(artifactId) {
      const onItsWay: LoadOnItsWay = { artifactId, savedSince: [], signedOutSince: false };
      loadsOnTheirWay.add(onItsWay);
      try {
        const loading = await transport.load(artifactId);
        if (loading.outcome === "loaded") {
          markOwner();
          if (!onItsWay.signedOutSince) {
            const attempts = structuredClone(loading.state.attempts);
            for (const { attemptId, saved } of onItsWay.savedSince) {
              addToAttempts(attempts, attemptId, saved);
            }
            keepAttempts(artifactId, attempts);
          }
        }
        if (loading.outcome === "signed out") forgetEverything();
        return loading;
      } finally {
        loadsOnTheirWay.delete(onItsWay);
      }
    },
    async save(artifactId, attemptId, answer) {
      const saving = await transport.save(artifactId, attemptId, answer);
      if (saving.outcome === "saved" || saving.outcome === "already answered") {
        markOwner();
        for (const onItsWay of loadsOnTheirWay) {
          if (onItsWay.artifactId === artifactId) {
            onItsWay.savedSince.push({ attemptId, saved: saving.answer });
          }
        }
        const attempts = keptAttempts(artifactId);
        addToAttempts(attempts, attemptId, saving.answer);
        keepAttempts(artifactId, attempts);
      }
      if (saving.outcome === "signed out") forgetEverything();
      return saving;
    },
  };
}

export function keptLibraryTransport(transport: LibraryTransport): LibraryTransport {
  return {
    async load() {
      const loading = await transport.load();
      if (loading.outcome === "signed out") forgetKeptState();
      if (loading.outcome !== "loaded") return loading;
      markOwner();
      keeping(() => {
        localStorage.setItem(keptSummariesKey, JSON.stringify(loading.state.summaries));
      });
      return loading;
    },
  };
}
