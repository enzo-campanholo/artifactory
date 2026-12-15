import { escapedAttribute } from "./html-attributes.ts";
import { applyReplacements, scanHtml, type Replacement } from "./html-reader.ts";

// `ptOf` is "of" in Portuguese, agreeing with the label's gender: "Demonstração do Teorema 2.1" but
// "Demonstração da Proposição 3.2".
const labels = {
  definition: { en: "Definition", pt: "Definição", ptOf: "da" },
  theorem: { en: "Theorem", pt: "Teorema", ptOf: "do" },
  proposition: { en: "Proposition", pt: "Proposição", ptOf: "da" },
  lemma: { en: "Lemma", pt: "Lema", ptOf: "do" },
  corollary: { en: "Corollary", pt: "Corolário", ptOf: "do" },
  example: { en: "Example", pt: "Exemplo", ptOf: "do" },
};

type StatementKind = keyof typeof labels;

export const claims: ReadonlySet<StatementKind> = new Set([
  "theorem",
  "proposition",
  "lemma",
  "corollary",
]);

export function isClaim(kind: StatementKind): boolean {
  return claims.has(kind);
}

// A heading's ID is its text slugged, which is never uppercase, so a statement's can't equal one.
export function statementAnchor(statementId: string): string {
  return `S-${statementId}`;
}

function escapedText(text: string): string {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

function bilingual({ en, pt }: { en: string; pt: string }, after = ""): string {
  return `<span data-lang="en">${en}${after}</span><span data-lang="pt">${pt}${after}</span>`;
}

// A kebab-case ID never holds "--", so no label part's ID can equal another statement's anchor
// or part.
function partId(statementId: string, part: "kind" | "number" | "name"): string {
  return `${statementAnchor(statementId)}--${part}`;
}

type Solution = "shown" | "empty";

// The page's frame fills in the number, which only it can count. The group is named by the label's
// parts rather than the label, whose full stop would follow the hidden number after a space.
export function statementParts({
  id,
  kind,
  name,
  solution,
}: {
  id: string;
  kind: StatementKind;
  name: string | undefined;
  solution: string | undefined;
}) {
  const shown = solution !== undefined && solution !== "";
  const named =
    name === undefined
      ? ""
      : ` <span class="statement-name" id="${escapedAttribute(partId(id, "name"))}">(${escapedText(name)})</span>`;
  return {
    attributes: {
      id: statementAnchor(id),
      "data-statement-id": id,
      "data-statement-kind": kind,
      ...(isClaim(kind) ? { "data-statement-claim": "" } : {}),
      ...(solution === undefined
        ? {}
        : { "data-statement-solution": (shown ? "shown" : "empty") satisfies Solution }),
      role: "group" as const,
      "aria-labelledby": [
        partId(id, "kind"),
        partId(id, "number"),
        ...(name === undefined ? [] : [partId(id, "name")]),
      ].join(" "),
    },
    label:
      `<span class="statement-label">` +
      `<strong class="statement-kind" id="${escapedAttribute(partId(id, "kind"))}">${bilingual(labels[kind])}</strong>` +
      `<span class="artifact-visually-hidden" id="${escapedAttribute(partId(id, "number"))}" data-statement-number="${escapedAttribute(id)}"></span>` +
      `${named}.</span>`,
    solution: shown
      ? withRunInLabel(
          solution,
          `<span class="statement-label"><strong>${bilingual({ en: "Solution", pt: "Solução" })}</strong>.</span>`,
        )
      : undefined,
  };
}

export function withRunInLabel(content: string, label: string): string {
  const first = scanHtml(content)[0];
  if (first?.kind === "open" && first.name === "p" && first.start === 0) {
    return applyReplacements(content, [
      { start: first.end + 1, end: first.end + 1, text: `${label} ` },
    ]);
  }
  return `<p>${label}</p>${content}`;
}

// Ref writes a citation with the statement's ID as its text, and the frame replaces the text with
// the label and number, or marks the citation unresolved for the check.
export function citationMarkup(to: string): string {
  return `<a class="citation" href="#${escapedAttribute(statementAnchor(to))}" data-citation="${escapedAttribute(to)}">${escapedText(to)}</a>`;
}

// The frame fills in the opening, since only the page can tell whether the proof follows its
// statement at once.
export function proofParts(of: string) {
  return {
    attributes: { "data-proof-of": of },
    label:
      `<span class="proof-label">` +
      `<strong class="proof-kind">${bilingual({ en: "Proof", pt: "Demonstração" })}</strong>` +
      `<span class="proof-of" data-proof-target="${escapedAttribute(of)}"></span>.</span>`,
    end: `<span class="proof-end"><span class="artifact-visually-hidden">${bilingual({ en: "End of proof.", pt: "Fim da demonstração." })}</span></span>`,
  };
}

function unresolvedCitationMarkup(to: string): string {
  return `<span class="citation" data-citation="${escapedAttribute(to)}">${escapedText(to)}</span>`;
}

interface NumberedStatement {
  id: string;
  kind: StatementKind;
  number: string | undefined;
  solution: Solution | undefined;
}

interface ScannedProof {
  of: string;
  followsStatement: boolean;
  // Offsets in the scanned content: the block's opening tag's insertion offset, and the start of
  // its opening slot's inner content.
  tagEnd: number;
  opening: number | undefined;
}

interface NumberSlot {
  id: string;
  innerStart: number;
  innerEnd: number;
}

interface CitationLink {
  to: string;
  openStart: number;
  openEnd: number;
  closeStart: number;
  closeEnd: number;
}

function hasClass(attributes: ReadonlyMap<string, string>, name: string): boolean {
  const value = attributes.get("class");
  return value !== undefined && value.trim().split(/\s+/).includes(name);
}

// A statement's number is the one the frame wrote on its first child, and a statement elsewhere has
// none. A proof follows its statement when the main column's element before it is the statement it
// proves.
function scanStatements(content: string): {
  inOrder: NumberedStatement[];
  statements: Map<string, NumberedStatement>;
  proofs: ScannedProof[];
  numberSlots: NumberSlot[];
  citations: CitationLink[];
  unresolvedCitations: string[];
} {
  const inOrder: NumberedStatement[] = [];
  const statements = new Map<string, NumberedStatement>();
  const proofs: ScannedProof[] = [];
  const numberSlots: NumberSlot[] = [];
  const citations: CitationLink[] = [];
  const unresolvedCitations: string[] = [];
  const openProofs: { proof: ScannedProof; depth: number }[] = [];
  let openNumberSlot: { id: string; innerStart: number; depth: number } | undefined;
  let openCitation: { to: string; openStart: number; openEnd: number; depth: number } | undefined;
  let previousStatement: string | undefined;
  let unnumbered: { statement: NumberedStatement; depth: number } | undefined;

  for (const token of scanHtml(content)) {
    if (token.kind === "close") {
      if (openProofs.at(-1)?.depth === token.depth) openProofs.pop();
      if (openNumberSlot !== undefined && token.depth === openNumberSlot.depth) {
        numberSlots.push({
          id: openNumberSlot.id,
          innerStart: openNumberSlot.innerStart,
          innerEnd: token.start,
        });
        openNumberSlot = undefined;
      }
      if (openCitation !== undefined && token.depth === openCitation.depth) {
        citations.push({
          to: openCitation.to,
          openStart: openCitation.openStart,
          openEnd: openCitation.openEnd,
          closeStart: token.start,
          closeEnd: token.end,
        });
        openCitation = undefined;
      }
      continue;
    }
    if (token.kind !== "open") continue;

    const { name, attributes, selfClosing, depth, start, end, insertAt } = token;
    if (unnumbered !== undefined && depth === unnumbered.depth + 1) {
      unnumbered.statement.number = attributes.get("data-number");
    }
    unnumbered = undefined;

    const statementId = attributes.get("data-statement-id");
    const kind = attributes.get("data-statement-kind") as StatementKind | undefined;
    const proofOf = attributes.get("data-proof-of");
    if (proofOf !== undefined) {
      const proof: ScannedProof = {
        of: proofOf,
        followsStatement: depth === 0 && previousStatement === proofOf,
        tagEnd: insertAt,
        opening: undefined,
      };
      proofs.push(proof);
      if (!selfClosing) openProofs.push({ proof, depth });
    }
    const innermostProof = openProofs.at(-1)?.proof;
    if (innermostProof !== undefined && attributes.has("data-proof-target")) {
      innermostProof.opening ??= end + 1;
    }
    if (depth === 0) previousStatement = statementId;
    if (statementId !== undefined && kind !== undefined) {
      const statement: NumberedStatement = {
        id: statementId,
        kind,
        number: undefined,
        solution: attributes.get("data-statement-solution") as Solution | undefined,
      };
      inOrder.push(statement);
      if (!statements.has(statementId)) statements.set(statementId, statement);
      unnumbered = { statement, depth };
    }

    if (name === "span" && !selfClosing) {
      const numberFor = attributes.get("data-statement-number");
      if (numberFor !== undefined) {
        openNumberSlot = { id: numberFor, innerStart: end + 1, depth };
      }
      const unresolved = attributes.get("data-citation");
      if (unresolved !== undefined && hasClass(attributes, "citation")) {
        unresolvedCitations.push(unresolved);
      }
    } else if (name === "a" && !selfClosing) {
      const cited = attributes.get("data-citation");
      if (cited !== undefined && hasClass(attributes, "citation")) {
        openCitation = { to: cited, openStart: start, openEnd: end, depth };
      }
    }
  }
  return { inOrder, statements, proofs, numberSlots, citations, unresolvedCitations };
}

// A proof right after its statement is marked so it stands closer to it. Any other proof of a claim
// gets " do Teorema 2.1" or " da Proposição 3.2" in its opening slot.
function proofReferences(
  proofs: ScannedProof[],
  statements: Map<string, NumberedStatement>,
): Replacement[] {
  return proofs.flatMap(({ of, followsStatement, tagEnd, opening }) => {
    if (followsStatement) return [{ start: tagEnd, end: tagEnd, text: " data-follows-statement" }];
    const proven = statements.get(of);
    if (opening === undefined || proven === undefined || !isClaim(proven.kind)) return [];
    const number = proven.number === undefined ? "" : `\u00a0${proven.number}`;
    return [
      {
        start: opening,
        end: opening,
        text:
          ` ${bilingual({ en: "of", pt: labels[proven.kind].ptOf })} ` +
          `<a href="#${escapedAttribute(statementAnchor(of))}">${bilingual(labels[proven.kind], number)}</a>`,
      },
    ];
  });
}

export function withStatementReferences(content: string): string {
  const { statements, proofs, numberSlots, citations } = scanStatements(content);
  const edits: Replacement[] = [...proofReferences(proofs, statements)];
  for (const { id, innerStart, innerEnd } of numberSlots) {
    const number = statements.get(id)?.number;
    if (number !== undefined) {
      edits.push({ start: innerStart, end: innerEnd, text: ` ${number}` });
    }
  }
  for (const { to, openStart, openEnd, closeStart, closeEnd } of citations) {
    const cited = statements.get(to);
    if (cited === undefined) {
      edits.push({ start: openStart, end: closeEnd + 1, text: unresolvedCitationMarkup(to) });
    } else {
      const number = cited.number === undefined ? "" : `\u00a0${cited.number}`;
      edits.push({
        start: openEnd + 1,
        end: closeStart,
        text: bilingual(labels[cited.kind], number),
      });
    }
  }
  return applyReplacements(content, edits);
}

export interface StatementOnPage {
  id: string;
  numbered: boolean;
  kind: StatementKind;
  solution: Solution | undefined;
}

export interface ProofOnPage {
  of: string;
  proves: StatementKind | undefined;
}

export function pageStatements(html: string): {
  statements: StatementOnPage[];
  proofs: ProofOnPage[];
  unresolvedCitations: string[];
} {
  const { inOrder, statements, proofs, numberSlots, unresolvedCitations } = scanStatements(html);
  const numbered = new Set(
    numberSlots.flatMap(({ id, innerStart, innerEnd }) =>
      innerEnd > innerStart ? [id] : [],
    ),
  );
  return {
    statements: inOrder.map(({ id, kind, solution }) => ({
      id,
      numbered: numbered.has(id),
      kind,
      solution,
    })),
    proofs: proofs.map(({ of }) => ({ of, proves: statements.get(of)?.kind })),
    unresolvedCitations,
  };
}
