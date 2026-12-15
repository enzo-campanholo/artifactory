import type { LibraryTransport } from "./transport.ts";

// The prefix is reserved for kept state, which signing out clears.
export const keptPrefix = "artifactory:";
export const keptSummariesKey = `${keptPrefix}library-summaries`;

// Outside the kept state's prefix, so signing out keeps it: an expired session on a device the owner
// studied on must show the sign-in notice, never a visitor's page.
export const ownerMarkKey = "artifactory-owner";

export function markOwner(): void {
  try {
    localStorage.setItem(ownerMarkKey, "");
  } catch {
    // Storage can be blocked or full. A public page then shows this device the visitor's form.
  }
}

export function keeping(write: () => void): void {
  try {
    write();
  } catch {
    // Storage can be full or turned off, and then nothing is kept: an artifact page starts from no
    // answers, and the Library paints its statuses after the load.
  }
}

export function forgetKeptState(): void {
  keeping(() => {
    const keys = Array.from({ length: localStorage.length }, (_, index) => localStorage.key(index));
    for (const key of keys) if (key?.startsWith(keptPrefix)) localStorage.removeItem(key);
  });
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
