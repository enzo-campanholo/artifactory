import { readFileSync } from "node:fs";
import { join } from "node:path";

// Each repository variable replaces its placeholder in wrangler.jsonc, once, before a deploy.
export const placeholders = {
  ARTIFACTORY_DOMAIN: "artifactory.example.com",
  D1_DATABASE_ID: "00000000-0000-0000-0000-000000000000",
  ACCESS_TEAM_DOMAIN: "https://example.cloudflareaccess.com",
  ACCESS_AUD: "example-access-aud",
};

export interface DeployedSite {
  domain: string;
  accessAud: string;
}

interface WranglerConfig {
  routes?: { pattern?: unknown }[];
  vars?: { ACCESS_AUD?: unknown };
}

function parseJsonc(text: string): unknown {
  let stripped = "";
  let index = 0;
  let inString = false;
  while (index < text.length) {
    const ch = text.charAt(index);
    const next = index + 1 < text.length ? text.charAt(index + 1) : "";
    if (inString) {
      stripped += ch;
      if (ch === "\\" && next !== "") {
        stripped += next;
        index += 2;
        continue;
      }
      if (ch === '"') inString = false;
      index += 1;
      continue;
    }
    if (ch === '"') {
      inString = true;
      stripped += ch;
      index += 1;
      continue;
    }
    if (ch === "/" && next === "/") {
      index += 2;
      while (index < text.length && text.charAt(index) !== "\n") index += 1;
      continue;
    }
    if (ch === "/" && next === "*") {
      index += 2;
      while (
        index < text.length &&
        !(text.charAt(index) === "*" && text.charAt(index + 1) === "/")
      ) {
        index += 1;
      }
      if (index >= text.length) return undefined;
      index += 2;
      continue;
    }
    stripped += ch;
    index += 1;
  }
  if (inString) return undefined;

  let cleaned = "";
  inString = false;
  for (let i = 0; i < stripped.length; i += 1) {
    const ch = stripped.charAt(i);
    if (inString) {
      cleaned += ch;
      if (ch === "\\" && i + 1 < stripped.length) {
        cleaned += stripped.charAt(i + 1);
        i += 1;
        continue;
      }
      if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') {
      inString = true;
      cleaned += ch;
      continue;
    }
    if (ch === ",") {
      let lookahead = i + 1;
      while (lookahead < stripped.length && /\s/.test(stripped.charAt(lookahead))) lookahead += 1;
      const closing = stripped.charAt(lookahead);
      if (closing === "}" || closing === "]") continue;
    }
    cleaned += ch;
  }
  try {
    return JSON.parse(cleaned) as unknown;
  } catch {
    return undefined;
  }
}

export function readDeployedSite(root: string): DeployedSite {
  const parsed = parseJsonc(readFileSync(join(root, "wrangler.jsonc"), "utf8"));
  const config =
    typeof parsed === "object" && parsed !== null ? (parsed as WranglerConfig) : undefined;
  const domain = config?.routes?.[0]?.pattern;
  const accessAud = config?.vars?.ACCESS_AUD;
  if (typeof domain !== "string" || typeof accessAud !== "string") {
    throw new Error("wrangler.jsonc has no route pattern or no ACCESS_AUD");
  }
  if (domain === placeholders.ARTIFACTORY_DOMAIN || accessAud === placeholders.ACCESS_AUD) {
    throw new Error(
      "wrangler.jsonc still has its placeholders: run scripts/deploy-config.ts first",
    );
  }
  return { domain, accessAud };
}
