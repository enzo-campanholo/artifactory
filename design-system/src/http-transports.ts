import { loadOverHttp, requestHeaders } from "./http-library-transport.ts";
import type { ArtifactState, SavedAnswer } from "./saved-state.ts";
import type { Transport } from "./transport.ts";

export { httpLibraryTransport } from "./http-library-transport.ts";

export function httpTransport(): Transport {
  const statePath = (artifactId: string) => `/api/state/${encodeURIComponent(artifactId)}`;
  return {
    load(artifactId) {
      return loadOverHttp<ArtifactState>(statePath(artifactId));
    },
    async save(artifactId, attemptId, { questionId, response, mark }) {
      try {
        const saved = await fetch(
          `${statePath(artifactId)}/attempts/${encodeURIComponent(attemptId)}/answers/${encodeURIComponent(questionId)}`,
          {
            method: "PUT",
            headers: { ...requestHeaders, "Content-Type": "application/json" },
            body: JSON.stringify({ response, mark }),
          },
        );
        if (saved.status === 201) {
          return { outcome: "saved", answer: (await saved.json()) as SavedAnswer };
        }
        if (saved.status === 401) return { outcome: "signed out" };
        if (saved.status === 409) {
          // Without a saved answer, the 409 means the question isn't in the deployed manifest.
          const body = (await saved.json()) as SavedAnswer | { error: string };
          if ("answeredAt" in body) return { outcome: "already answered", answer: body };
          return { outcome: "artifact changed" };
        }
        return { outcome: "failed" };
      } catch {
        return { outcome: "failed" };
      }
    },
  };
}
