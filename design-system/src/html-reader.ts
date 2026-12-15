import { Parser } from "htmlparser2";

export type HtmlToken =
  | {
      kind: "open";
      name: string;
      attributes: ReadonlyMap<string, string>;
      selfClosing: boolean;
      depth: number;
      start: number;
      end: number;
      insertAt: number;
    }
  | { kind: "close"; name: string; depth: number; start: number; end: number }
  | { kind: "text"; raw: string; decoded: string; depth: number; start: number; end: number }
  | {
      kind: "raw";
      name: "script" | "style";
      attributes: ReadonlyMap<string, string>;
      content: string;
      depth: number;
      start: number;
      tagEnd: number;
      end: number;
    };

export type HtmlSource = string | Iterable<HtmlToken>;

export interface Replacement {
  start: number;
  end: number;
  text: string;
}

const voidElements = new Set([
  "area",
  "base",
  "basefont",
  "br",
  "col",
  "command",
  "embed",
  "frame",
  "hr",
  "img",
  "input",
  "isindex",
  "keygen",
  "link",
  "meta",
  "param",
  "source",
  "track",
  "wbr",
]);

const emptyAttributes: ReadonlyMap<string, string> = new Map();

function toAttributeMap(attribs: Record<string, string>): ReadonlyMap<string, string> {
  let map: Map<string, string> | undefined;
  for (const name in attribs) {
    map ??= new Map();
    map.set(name, attribs[name] ?? "");
  }
  return map ?? emptyAttributes;
}

export function tokensOf(source: HtmlSource): Iterable<HtmlToken> {
  return typeof source === "string" ? scanHtml(source) : source;
}

// Streams chunks into htmlparser2 so callers that break early (e.g. reading <html> or the first
// <h2>) parse only the prefix they need, and full-document passes never retain all tokens at once.
export function* scanHtml(html: string): Generator<HtmlToken> {
  const queue: HtmlToken[] = [];
  let depth = 0;
  let pendingText: { start: number; end: number; decoded: string; depth: number } | undefined;
  let openRaw:
    | {
        name: "script" | "style";
        attributes: ReadonlyMap<string, string>;
        depth: number;
        start: number;
        tagEnd: number;
      }
    | undefined;
  let ignoreNextImpliedClose = false;

  function flushText(): void {
    if (pendingText === undefined) return;
    queue.push({
      kind: "text",
      raw: html.slice(pendingText.start, pendingText.end + 1),
      decoded: pendingText.decoded,
      depth: pendingText.depth,
      start: pendingText.start,
      end: pendingText.end,
    });
    pendingText = undefined;
  }

  const parser = new Parser(
    {
      onopentag(rawName, attribs, isImplied) {
        if (isImplied) return;
        flushText();
        const name = rawName.toLowerCase();
        const start = parser.startIndex;
        const end = parser.endIndex;
        const attributes = toAttributeMap(attribs);
        const trailingSlash = html[end - 1] === "/";
        if (name === "script" || name === "style") {
          if (trailingSlash) {
            queue.push({
              kind: "raw",
              name,
              attributes,
              content: "",
              depth,
              start,
              tagEnd: end,
              end,
            });
            ignoreNextImpliedClose = true;
            return;
          }
          openRaw = { name, attributes, depth, start, tagEnd: end };
          return;
        }
        const selfClosing = voidElements.has(name) || trailingSlash;
        queue.push({
          kind: "open",
          name,
          attributes,
          selfClosing,
          depth,
          start,
          end,
          insertAt: trailingSlash ? end - 1 : end,
        });
        if (selfClosing) ignoreNextImpliedClose = true;
        else depth += 1;
      },
      ontext(chunk) {
        if (openRaw !== undefined) return;
        const start = parser.startIndex;
        const end = parser.endIndex;
        if (pendingText?.depth === depth) {
          pendingText.end = end;
          pendingText.decoded += chunk;
        } else {
          flushText();
          pendingText = { start, end, decoded: chunk, depth };
        }
      },
      onclosetag(rawName, isImplied) {
        if (openRaw !== undefined) {
          const name = rawName.toLowerCase();
          if (name === openRaw.name) {
            const closeStart = isImplied ? html.length : parser.startIndex;
            const end = isImplied ? html.length - 1 : parser.endIndex;
            queue.push({
              kind: "raw",
              name: openRaw.name,
              attributes: openRaw.attributes,
              content: html.slice(openRaw.tagEnd + 1, closeStart),
              depth: openRaw.depth,
              start: openRaw.start,
              tagEnd: openRaw.tagEnd,
              end,
            });
            openRaw = undefined;
          }
          return;
        }
        if (ignoreNextImpliedClose && isImplied) {
          ignoreNextImpliedClose = false;
          return;
        }
        flushText();
        depth = Math.max(0, depth - 1);
        if (!isImplied) {
          queue.push({
            kind: "close",
            name: rawName.toLowerCase(),
            depth,
            start: parser.startIndex,
            end: parser.endIndex,
          });
        }
      },
      oncomment() {
        if (openRaw === undefined) flushText();
      },
      onprocessinginstruction() {
        if (openRaw === undefined) flushText();
      },
    },
    { recognizeSelfClosing: true },
  );

  let offset = 0;
  let chunkSize = 512;
  while (offset < html.length) {
    const next = Math.min(html.length, offset + chunkSize);
    parser.write(html.slice(offset, next));
    offset = next;
    chunkSize = 8192;
    if (queue.length > 0) {
      yield* queue;
      queue.length = 0;
    }
  }
  parser.end();
  flushText();
  if (queue.length > 0) yield* queue;
}

export function decodeHtmlEntities(text: string): string {
  if (!text.includes("&")) return text;
  return text
    .split("<")
    .map((part) => {
      if (!part.includes("&")) return part;
      let decoded = "";
      const parser = new Parser({
        ontext(chunk) {
          decoded += chunk;
        },
      });
      parser.end(part);
      return decoded;
    })
    .join("<");
}

export function applyReplacements(html: string, edits: readonly Replacement[]): string {
  if (edits.length === 0) return html;
  const sorted = [...edits].sort((a, b) => a.start - b.start || a.end - b.end);
  let written = "";
  let from = 0;
  for (const { start, end, text } of sorted) {
    if (start < from) {
      throw new Error(
        `overlapping HTML replacements at offset ${String(start)} (previous ended at ${String(from)})`,
      );
    }
    written += html.slice(from, start) + text;
    from = end;
  }
  return written + html.slice(from);
}
