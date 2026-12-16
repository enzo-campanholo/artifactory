import { scanHtml } from "@artifactory/design-system/html-reader";
import { describe, expect, it } from "vitest";

function nesting(html: string): string[] {
  return [...scanHtml(html)].map((token) => {
    const label = token.kind === "text" ? JSON.stringify(token.decoded) : token.name;
    return `${"  ".repeat(token.depth)}${token.kind} ${label}`;
  });
}

// Every build pass and the check read rendered pages through this reader, and none of them yet
// reads an element nested this way, so no built page shows the nesting: the reader's tokens do.
describe("the reader of rendered HTML", () => {
  it.each([
    ["an output in a button", "button", "output"],
    ["a datalist in a button", "button", "datalist"],
    ["a button in a select", "select", "button"],
  ])("reads %s inside it, as written", (_, outer, inner) => {
    expect(nesting(`<div><${outer}><${inner}>1</${inner}></${outer}><p>2</p></div>`)).toEqual([
      "open div",
      `  open ${outer}`,
      `    open ${inner}`,
      '      text "1"',
      `    close ${inner}`,
      `  close ${outer}`,
      "  open p",
      '    text "2"',
      "  close p",
      "close div",
    ]);
  });
});
