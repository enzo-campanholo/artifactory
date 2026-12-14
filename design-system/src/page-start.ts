import { httpLibraryTransport, httpTransport } from "./http-transports.ts";
import { keptAttempts, keptLibraryTransport, keptTransport } from "./kept-state.ts";
import {
  memoryLibraryTransport,
  startLibraryStatuses,
  type LibraryStatuses,
} from "./library-statuses.ts";
import type { Question } from "./scoring.ts";
import { memoryTransport, startStore, type Store } from "./state.ts";
import type { LibraryTransport, Transport } from "./transport.ts";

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

export function startLibraryPage(
  { deployed, buildId }: { deployed: boolean; buildId: string },
  server: LibraryTransport = httpLibraryTransport(),
): LibraryStatuses {
  return startLibraryStatuses({
    buildId,
    transport: deployed
      ? keptLibraryTransport(server)
      : memoryLibraryTransport({ buildId, summaries: {} }),
  });
}
