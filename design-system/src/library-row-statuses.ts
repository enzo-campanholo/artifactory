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
  return `${String(answered)} of ${String(total)} answered`;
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

// The load corrects In progress row by row rather than redrawing it: a row whose artifact stays in
// progress keeps its node and every part the load doesn't change, so a link focused while the load
// was pending keeps focus. The rows keep the list's order, so a kept row never has to move.
function reconcileRow(shown: Element, wanted: Element) {
  const parts = [...wanted.children];
  if (shown.childElementCount !== parts.length) {
    shown.replaceChildren(...parts);
    return;
  }
  [...shown.children].forEach((part, index) => {
    const replacement = parts[index];
    if (replacement !== undefined && part.outerHTML !== replacement.outerHTML) {
      part.replaceWith(replacement);
    }
  });
}

function reconcileRows(list: Element, going: HTMLElement[]) {
  const wanted = new Set(going.map((row) => row.dataset.artifactId));
  const shown = new Map<string | undefined, HTMLElement>();
  for (const row of list.querySelectorAll<HTMLElement>(":scope > .library-row")) {
    if (wanted.has(row.dataset.artifactId)) shown.set(row.dataset.artifactId, row);
    else row.remove();
  }
  let next = list.firstElementChild;
  for (const row of going) {
    const kept = shown.get(row.dataset.artifactId);
    if (kept === undefined) {
      list.insertBefore(row, next);
      continue;
    }
    if (kept !== next) list.insertBefore(kept, next);
    reconcileRow(kept, row);
    next = kept.nextElementSibling;
  }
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
  if (going.length === 0) {
    place.replaceChildren();
    return;
  }
  const list = place.querySelector(":scope > .library-part > .library-list");
  if (list === null) {
    place.replaceChildren(
      element(
        "section",
        { class: "library-part" },
        element("h2", { class: "library-label" }, "In progress"),
        element("ol", { class: "library-list" }, ...going),
      ),
    );
    return;
  }
  reconcileRows(list, going);
}

export function showRowStatuses(statuses: LibraryStatuses): void {
  statuses.subscribe(() => {
    show(statuses);
  });
  show(statuses);
}
