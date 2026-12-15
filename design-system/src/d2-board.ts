import { paintWithTokens } from "./d2-tokens.ts";

// D2 lays text without a size, such as a code label's, out at a standalone SVG's 16 px, which an
// inline board would otherwise inherit from the page. D2 also joins shape outlines and connections
// round and caps connections round, and DESIGN.md's corners are square.
const standardStyle =
  "<style>.d2-svg{font-size:16px}.d2-svg .shape{stroke-linejoin:miter}" +
  ".d2-svg .connection{stroke-linejoin:miter;stroke-linecap:square}</style>";

export function drawInStandard(svg: string): string {
  return withSquareElbows(withoutMotion(useFrameFont(paintWithTokens(svg)))).replace(
    /<svg class="[^"]*\bd2-svg\b[^"]*"[^>]*>/,
    (root) => `${root}${standardStyle}`,
  );
}

// D2 embeds a base64 WOFF of every face it uses in every diagram. Regular, bold and semibold are
// the page's own frame face (`Archivo Variable` at 88% width, 500 and 700), already loaded once
// for the document, so pointing those rules at the frame tokens drops the duplicate font copies.
// Italic and mono stay embedded because the page doesn't load Archivo italic or D2's code face.
function useFrameFont(svg: string): string {
  return svg
    .replace(
      /@font-face\s*\{\s*font-family:\s*"?d2-[\w-]+-font-(?:regular|bold|semibold)"?;\s*src:\s*url\("?data:application\/font-woff;base64,[\w+/=]+"?\);\s*\}/g,
      "",
    )
    .replace(
      /font-family:\s*"d2-[\w-]+-font-(regular|bold|semibold)";/g,
      (_rule, face: string) =>
        `font-family:var(--font-frame);font-stretch:var(--font-stretch-frame);font-weight:var(--font-weight-${face === "regular" ? "frame" : "frame-strong"});`,
    );
}

// D2 rounds a connection's bend with `S`, whose control point is the corner, so a line to it and
// on to the end point bends square. A curved connection is drawn with `C` and keeps its curve.
const number = String.raw`-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?`;
const roundBend = new RegExp(
  String.raw`S\s*(${number})[\s,]+(${number})[\s,]+(${number})[\s,]+(${number})`,
  "g",
);

function withSquareElbows(svg: string): string {
  return svg.replace(/<path\b[^>]*\bclass="[^"]*\bconnection\b[^"]*"[^>]*>/g, (path) =>
    path.replace(
      /\bd="([^"]*)"/,
      (_, data: string) => `d="${data.replace(roundBend, "L $1 $2 L $3 $4")}"`,
    ),
  );
}

// An animated connection keeps its dashes and stops moving.
function withoutMotion(svg: string): string {
  return svg.replace(/animation:[^;"]*;?/g, "");
}

export function smallestLabelSize(svg: string): number {
  const sizes = [...svg.matchAll(/font-size(?:="|:\s*)(\d+(?:\.\d+)?)/g)].map(([, size]) =>
    Number(size),
  );
  return Math.min(...sizes);
}

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

const d2Root = /<svg class="[^"]*\bd2-svg\b[^"]*"[^>]*>/;

function boxOf(board: string): Box {
  const [x = 0, y = 0, width = 0, height = 0] = (
    /\bviewBox="([^"]*)"/.exec(d2Root.exec(board)?.[0] ?? "")?.[1] ?? ""
  )
    .trim()
    .split(/[\s,]+/)
    .map(Number);
  return { x, y, width, height };
}

// D2 sizes each board to its own content, from an origin that isn't 0, so a part would move and
// shrink between steps. Every board gets the union of their boxes, as the inner `d2-svg`'s viewBox
// and as the root's size, and keeps its own box for print.
export function inOneFrame(boards: readonly string[]): {
  frame: Box;
  boards: { svg: string; box: Box }[];
} {
  const boxes = boards.map(boxOf);
  const x = Math.min(...boxes.map((box) => box.x));
  const y = Math.min(...boxes.map((box) => box.y));
  const frame = {
    x,
    y,
    width: Math.max(...boxes.map((box) => box.x + box.width)) - x,
    height: Math.max(...boxes.map((box) => box.y + box.height)) - y,
  };
  const size = `width="${String(frame.width)}" height="${String(frame.height)}"`;
  const sized = (tag: string, viewBox: number[]) =>
    tag
      .replace(/\swidth="[^"]*"/, "")
      .replace(/\sheight="[^"]*"/, "")
      .replace(/\bviewBox="[^"]*"/, `${size} viewBox="${viewBox.join(" ")}"`);
  return {
    frame,
    boards: boards.map((board, index) => ({
      svg: board
        .replace(/<svg\b[^>]*>/, (root) => sized(root, [0, 0, frame.width, frame.height]))
        .replace(d2Root, (root) => sized(root, [x, y, frame.width, frame.height])),
      box: boxes[index] ?? frame,
    })),
  };
}
