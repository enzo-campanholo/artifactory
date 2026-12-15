import type { LibraryStatuses } from "./library-statuses.ts";
import type { Summary } from "./scoring.ts";

function element<K extends keyof HTMLElementTagNameMap>(
  name: K,
  attributes: Record<string, string>,
  ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const created = document.createElement(name);
  for (const [attribute, value] of Object.entries(attributes)) {
    created.setAttribute(attribute, value);
  }
  created.append(...children);
  return created;
}

function indexStatus({ progress: { answered, total }, finished }: Summary): string {
  if (answered === 0) return "";
  return finished ? "Finished" : `${String(answered)} of ${String(total)}`;
}

function inProgress({ progress: { answered, total }, finished }: Summary): string {
  if (answered === 0 || finished) return "";
  return `In progress · ${String(answered)} of ${String(total)} answered`;
}

function showIndexStatus(row: HTMLElement, text: string) {
  const meta = row.querySelector(":scope > .library-index-meta");
  let status = meta?.querySelector(":scope > .library-index-status");
  if (text === "") {
    status?.remove();
    return;
  }
  if (status == null) {
    status = meta?.insertBefore(document.createElement("span"), meta.firstChild);
    status?.setAttribute("class", "library-index-status");
  }
  if (status != null && status.textContent !== text) status.textContent = text;
}

function inProgressRow(indexRow: HTMLElement, status: string): HTMLElement {
  const title = indexRow.querySelector<HTMLAnchorElement>(":scope > .library-index-title");
  const meta = indexRow.querySelector(":scope > .library-index-meta");
  const { artifactId = "", subject = "", subjectLang = "" } = indexRow.dataset;
  const published = meta?.querySelector(":scope > time");
  const isPublic = meta?.querySelector(":scope > .library-public") != null;
  const line = element(
    "p",
    { class: "library-meta" },
    element("span", { lang: subjectLang }, subject),
  );
  if (published != null) {
    line.append(
      element(
        "time",
        { datetime: published.getAttribute("datetime") ?? "" },
        published.textContent,
      ),
    );
  }
  if (isPublic) line.append(element("strong", { class: "library-public" }, "Public"));
  return element(
    "li",
    { class: "library-row", "data-artifact-id": artifactId, "data-subject": subject },
    element(
      "a",
      { class: "library-title", href: title?.getAttribute("href") ?? "", lang: title?.lang ?? "" },
      title?.textContent ?? "",
    ),
    line,
    element("p", { class: "library-status" }, status),
  );
}

function show(statuses: LibraryStatuses) {
  if (!statuses.loaded) return;
  const going: HTMLElement[] = [];
  for (const row of document.querySelectorAll<HTMLElement>(".library-index-row")) {
    const rowSummary = statuses.summary(row.dataset.artifactId ?? "");
    showIndexStatus(row, rowSummary === undefined ? "" : indexStatus(rowSummary));
    const status = rowSummary === undefined ? "" : inProgress(rowSummary);
    if (status !== "") going.push(inProgressRow(row, status));
  }
  const place = document.querySelector(".library-in-progress");
  if (place === null) return;
  const shown = document.createElement("div");
  if (going.length > 0) {
    shown.append(
      element(
        "section",
        { class: "library-part" },
        element("h2", { class: "library-label" }, "In progress"),
        element("ol", { class: "library-list" }, ...going),
      ),
    );
  }
  if (shown.innerHTML !== place.innerHTML) place.replaceChildren(...shown.childNodes);
}

export function showRowStatuses(statuses: LibraryStatuses): void {
  statuses.subscribe(() => {
    show(statuses);
  });
  show(statuses);
}
