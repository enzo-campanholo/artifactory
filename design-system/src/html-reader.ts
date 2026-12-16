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
  | { kind: "text"; decoded: string; depth: number; start: number; end: number }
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

// Children of these are SVG or MathML, where `<script>`, `<style>` and `<title>` hold markup, and
// children of the integration points are HTML again, as htmlparser2's own Parser decides it.
const foreignElements = new Set(["svg", "math"]);
const htmlIntegrationPoints = new Set([
  "mi",
  "mo",
  "mn",
  "ms",
  "mtext",
  "annotation-xml",
  "foreignobject",
  "desc",
  "title",
]);

const emptyAttributes: ReadonlyMap<string, string> = new Map();

export function tokensOf(source: HtmlSource): Iterable<HtmlToken> {
  return typeof source === "string" ? scanHtml(source) : source;
}

// htmlparser2 12 exports no Tokenizer, but its Parser is the Tokenizer's callbacks, so overriding
// every one of them reads the Tokenizer's events as written, with none of the Parser's tree
// building, which closes some elements HTML nests, such as an output in a button. Each offset is
// the one the Parser reports for the same event.
class SourceTokens extends Parser {
  readonly queue: HtmlToken[] = [];
  readonly #html: string;
  #depth = 0;
  // Whether the elements open at each depth hold SVG or MathML.
  readonly #foreign = [false];
  #cursor = 0;
  #pendingText: { start: number; end: number; decoded: string; depth: number } | undefined;
  #openTag:
    { name: string; start: number; attributes: Map<string, string> | undefined } | undefined;
  #attributeName = "";
  #attributeValue = "";
  #openRaw:
    | {
        name: "script" | "style";
        attributes: ReadonlyMap<string, string>;
        depth: number;
        start: number;
        tagEnd: number;
      }
    | undefined;

  constructor(html: string) {
    super(null, { recognizeSelfClosing: true });
    this.#html = html;
  }

  #flushText(): void {
    if (this.#pendingText === undefined) return;
    const { decoded, depth, start, end } = this.#pendingText;
    this.queue.push({ kind: "text", decoded, depth, start, end });
    this.#pendingText = undefined;
  }

  #text(decoded: string, end: number): void {
    if (this.#openRaw !== undefined) return;
    if (this.#pendingText === undefined) {
      this.#pendingText = { start: this.#cursor, end, decoded, depth: this.#depth };
    } else {
      this.#pendingText.end = end;
      this.#pendingText.decoded += decoded;
    }
  }

  override isInForeignContext(): boolean {
    return this.#foreign[this.#depth] === true;
  }

  override ontext(start: number, endIndex: number): void {
    this.#text(this.#html.slice(start, endIndex), endIndex - 1);
    this.#cursor = endIndex;
  }

  override ontextentity(codePoint: number, endIndex: number): void {
    this.#text(String.fromCodePoint(codePoint), endIndex - 1);
    this.#cursor = endIndex;
  }

  override onopentagname(start: number, endIndex: number): void {
    const written = this.#html.slice(start, endIndex).toLowerCase();
    // HTML reads an `image` as an `img`, and SVG's own `image` stays one.
    const name = written === "image" && !this.isInForeignContext() ? "img" : written;
    this.#openTag = { name, start: start - 1, attributes: undefined };
  }

  override onattribname(start: number, endIndex: number): void {
    this.#attributeName = this.#html.slice(start, endIndex).toLowerCase();
  }

  override onattribdata(start: number, endIndex: number): void {
    this.#attributeValue += this.#html.slice(start, endIndex);
  }

  override onattribentity(codePoint: number): void {
    this.#attributeValue += String.fromCodePoint(codePoint);
  }

  override onattribend(): void {
    if (this.#openTag !== undefined) {
      this.#openTag.attributes ??= new Map();
      if (!this.#openTag.attributes.has(this.#attributeName)) {
        this.#openTag.attributes.set(this.#attributeName, this.#attributeValue);
      }
    }
    this.#attributeValue = "";
  }

  override onopentagend(endIndex: number): void {
    this.#endOpenTag(endIndex, false);
  }

  override onselfclosingtag(endIndex: number): void {
    this.#endOpenTag(endIndex, true);
  }

  #endOpenTag(end: number, trailingSlash: boolean): void {
    this.#cursor = end + 1;
    if (this.#openTag === undefined) return;
    const { name, start } = this.#openTag;
    const attributes = this.#openTag.attributes ?? emptyAttributes;
    this.#openTag = undefined;
    this.#flushText();
    const depth = this.#depth;
    if (name === "script" || name === "style") {
      if (trailingSlash) {
        this.queue.push({
          kind: "raw",
          name,
          attributes,
          content: "",
          depth,
          start,
          tagEnd: end,
          end,
        });
      } else {
        this.#openRaw = { name, attributes, depth, start, tagEnd: end };
      }
      return;
    }
    const selfClosing = trailingSlash || voidElements.has(name);
    this.queue.push({
      kind: "open",
      name,
      attributes,
      selfClosing,
      depth,
      start,
      end,
      insertAt: trailingSlash ? this.#slashBefore(end) : end,
    });
    if (selfClosing) return;
    this.#foreign[depth + 1] =
      foreignElements.has(name) ||
      (!htmlIntegrationPoints.has(name) && this.#foreign[depth] === true);
    this.#depth = depth + 1;
  }

  // Only whitespace can stand between a self-closing tag's slash and its ">".
  #slashBefore(end: number): number {
    let at = end - 1;
    while (this.#html[at] !== "/") at -= 1;
    return at;
  }

  override onclosetag(start: number, endIndex: number): void {
    this.#cursor = endIndex + 1;
    const name = this.#html.slice(start, endIndex).toLowerCase();
    const tagStart = start - 2;
    if (this.#openRaw !== undefined) {
      if (name === this.#openRaw.name) this.#closeRaw(tagStart, endIndex);
      return;
    }
    this.#flushText();
    this.#depth = Math.max(0, this.#depth - 1);
    this.queue.push({ kind: "close", name, depth: this.#depth, start: tagStart, end: endIndex });
  }

  #closeRaw(closeStart: number, end: number): void {
    if (this.#openRaw === undefined) return;
    const { name, attributes, depth, start, tagEnd } = this.#openRaw;
    const content = this.#html.slice(tagEnd + 1, closeStart);
    this.queue.push({ kind: "raw", name, attributes, content, depth, start, tagEnd, end });
    this.#openRaw = undefined;
  }

  #notText(endIndex: number): void {
    if (this.#openRaw === undefined) this.#flushText();
    this.#cursor = endIndex + 1;
  }

  override oncomment(_start: number, endIndex: number): void {
    this.#notText(endIndex);
  }

  // As the Parser does, CDATA is text in SVG and MathML and a comment elsewhere.
  override oncdata(start: number, endIndex: number, endOffset: number): void {
    if (this.isInForeignContext()) {
      this.#text(this.#html.slice(start, endIndex - endOffset), endIndex);
      this.#cursor = endIndex + 1;
    } else {
      this.#notText(endIndex);
    }
  }

  override ondeclaration(_start: number, endIndex: number): void {
    this.#notText(endIndex);
  }

  override onprocessinginstruction(_start: number, endIndex: number): void {
    this.#notText(endIndex);
  }

  override onend(): void {
    this.#closeRaw(this.#html.length, this.#html.length - 1);
    this.#flushText();
  }
}

// Streams chunks into htmlparser2 so callers that break early (e.g. reading <html> or the first
// <h2>) parse only the prefix they need, and full-document passes never retain all tokens at once.
export function* scanHtml(html: string): Generator<HtmlToken> {
  const reader = new SourceTokens(html);
  let offset = 0;
  let chunkSize = 512;
  while (offset < html.length) {
    const next = Math.min(html.length, offset + chunkSize);
    reader.write(html.slice(offset, next));
    offset = next;
    chunkSize = 8192;
    if (reader.queue.length > 0) {
      yield* reader.queue;
      reader.queue.length = 0;
    }
  }
  reader.end();
  if (reader.queue.length > 0) yield* reader.queue;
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
