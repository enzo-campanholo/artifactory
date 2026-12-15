import type { LibrarySummaries } from "./saved-state.ts";
import type { LibraryTransport, LoadOutcome } from "./transport.ts";

// Sent so that Cloudflare Access answers an expired session with 401 instead of a login redirect.
export const requestHeaders = { "X-Requested-With": "XMLHttpRequest" };

export async function loadOverHttp<State>(path: string): Promise<LoadOutcome<State>> {
  try {
    const response = await fetch(path, { headers: requestHeaders });
    if (response.status === 401) return { outcome: "signed out" };
    if (!response.ok) return { outcome: "failed" };
    return { outcome: "loaded", state: (await response.json()) as State };
  } catch {
    return { outcome: "failed" };
  }
}

export function httpLibraryTransport(): LibraryTransport {
  return {
    load() {
      return loadOverHttp<LibrarySummaries>("/api/library");
    },
  };
}
