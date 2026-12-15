import { httpTransport } from "./http-transports.ts";
import { keptAttempts, keptTransport } from "./kept-state.ts";
import type { Question } from "./scoring.ts";
import { memoryTransport, startStore, type Store } from "./state.ts";
import type { Transport } from "./transport.ts";

export interface ArtifactPage {
  deployed: boolean;
  viewer: "owner" | "visitor" | undefined;
  artifactId: string;
  contentHash: string;
  questions: Question[];
}

export function startArtifactPage(
  { deployed, viewer, artifactId, contentHash, questions }: ArtifactPage,
  server: Transport = httpTransport(),
): Store {
  // A visitor's answers stay on the page: the state API would refuse them, and they aren't the owner's.
  const owners = deployed && viewer !== "visitor";
  return startStore({
    artifactId,
    contentHash,
    questions,
    transport: owners ? keptTransport(server) : memoryTransport({ contentHash, attempts: [] }),
    startFrom: owners ? keptAttempts(artifactId) : [],
  });
}
