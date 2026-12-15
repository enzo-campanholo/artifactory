import { httpLibraryTransport } from "./http-library-transport.ts";
import { keptLibraryTransport } from "./kept-library.ts";
import {
  memoryLibraryTransport,
  startLibraryStatuses,
  type LibraryStatuses,
} from "./library-statuses.ts";
import type { LibraryTransport } from "./transport.ts";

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
