// LibraryLayout writes this inline, right after the list of every artifact, so the statuses this
// device last loaded paint with the rows: each row's status, and "In progress" above the list. The
// load only corrects them. It writes exactly the markup library-row-statuses.ts writes, so a load
// that agrees leaves the page as it is; seam 3 holds both to one literal.
/* global document, localStorage */
{
  const { keptSummariesKey = "" } = document.currentScript?.dataset ?? {};
  /** @type {Partial<Record<string, { progress?: { answered?: unknown, total?: unknown }, finished?: unknown }>>} */
  let kept = {};
  try {
    kept =
      /** @type {typeof kept | null} */ (
        JSON.parse(localStorage.getItem(keptSummariesKey) ?? "{}")
      ) ?? {};
  } catch {
    // A copy that can't be read paints no statuses, and the load fills them in.
  }

  /**
   * @param {string} name
   * @param {Record<string, string>} attributes
   * @param {...(Node | string)} children
   */
  const element = (name, attributes, ...children) => {
    const created = document.createElement(name);
    for (const [attribute, value] of Object.entries(attributes)) {
      created.setAttribute(attribute, value);
    }
    created.append(...children);
    return created;
  };

  /** @type {HTMLElement[]} */
  const going = [];
  for (const row of document.querySelectorAll(".library-index-row")) {
    if (!(row instanceof HTMLElement)) continue;
    const { artifactId = "", subject = "", subjectLang = "" } = row.dataset;
    const summary = Object.hasOwn(kept, artifactId) ? kept[artifactId] : undefined;
    const { answered, total } = summary?.progress ?? {};
    if (typeof answered !== "number" || typeof total !== "number" || answered === 0) continue;
    const finished = summary?.finished === true;
    const meta = row.querySelector(":scope > .library-index-meta");
    meta?.prepend(
      element(
        "span",
        { class: "library-index-status" },
        finished ? "Finished" : `${String(answered)} of ${String(total)}`,
      ),
    );
    if (finished) continue;
    const title = row.querySelector(":scope > .library-index-title");
    const published = meta?.querySelector(":scope > time");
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
    if (meta?.querySelector(":scope > .library-public") != null) {
      line.append(element("strong", { class: "library-public" }, "Public"));
    }
    going.push(
      element(
        "li",
        { class: "library-row", "data-artifact-id": artifactId, "data-subject": subject },
        element(
          "a",
          {
            class: "library-title",
            href: title?.getAttribute("href") ?? "",
            lang: title?.getAttribute("lang") ?? "",
          },
          title?.textContent ?? "",
        ),
        line,
        element(
          "p",
          { class: "library-status" },
          `In progress · ${String(answered)} of ${String(total)} answered`,
        ),
      ),
    );
  }
  if (going.length > 0) {
    document
      .querySelector(".library-in-progress")
      ?.append(
        element(
          "section",
          { class: "library-part" },
          element("h2", { class: "library-label" }, "In progress"),
          element("ol", { class: "library-list" }, ...going),
        ),
      );
  }
}
