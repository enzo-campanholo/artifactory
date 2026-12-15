import { escapedAttribute } from "./html-attributes.ts";
import { tokensOf, type HtmlSource } from "./html-reader.ts";

// A component checks its own rules as it renders. In a build, a broken one renders a marker in its
// place, so the check reports every broken rule in one run, each at its component's tag. Elsewhere,
// as in `astro dev`, the rule throws, so Astro's overlay names it.

// Each component's module under `@artifactory/design-system/`.
const modules = {
  Figure: "figure",
  Matching: "matching",
  NumericQuestion: "numeric-question",
  OpenQuestion: "open-question",
  SingleChoice: "single-choice",
  Stage: "stage",
  Stepper: "stepper",
} as const;

export type RuledComponent = keyof typeof modules;

class BrokenRule extends Error {}

// A rule a part shares between components names each of them, as "Figure or Stepper: …".
export function brokenRule(
  named: RuledComponent | readonly RuledComponent[],
  rule: string,
): BrokenRule {
  return new BrokenRule(`${typeof named === "string" ? named : named.join(" or ")}: ${rule}`);
}

// Astro renders the pages in the process that runs the integrations, but loads this module again
// for them, so the build's choice reaches the components through a global.
const markersWanted = Symbol.for("artifactory.component-rule-markers");
const shared = globalThis as typeof globalThis & { [markersWanted]?: true };

// Only the pass that reads the markers asks for them, so no build renders one that nothing reports.
export function renderBrokenRulesAsMarkers(): void {
  shared[markersWanted] = true;
}

// A component renders what `checked` holds, or else the marker in its place.
type RuleCheck<T> = { checked: T; marker?: undefined } | { checked?: undefined; marker: string };

export async function unlessRuleBroken<T>(
  component: RuledComponent,
  render: () => Promise<T> | T,
): Promise<RuleCheck<T>> {
  try {
    return { checked: await render() };
  } catch (error) {
    if (!(error instanceof BrokenRule) || shared[markersWanted] !== true) throw error;
    return {
      marker: `<template data-component-rule="${component}" data-message="${escapedAttribute(error.message)}"></template>`,
    };
  }
}

// A rendered component names itself on its outermost element, as its marker does when it's broken,
// so the check can count every instance in the page's order.
export function ruledInstance(component: RuledComponent) {
  return { "data-component": component };
}

export interface ComponentOnPage {
  module: string;
  brokenRule: string | undefined;
}

// Each instance of a component that checks its rules, broken or not, in the page's order.
export function componentsOnPage(source: HtmlSource): ComponentOnPage[] {
  const found: ComponentOnPage[] = [];
  for (const token of tokensOf(source)) {
    if (token.kind !== "open") continue;
    if (token.name === "template") {
      const marked = token.attributes.get("data-component-rule");
      const message = token.attributes.get("data-message");
      if (marked !== undefined && message !== undefined) {
        found.push({ module: modules[marked as RuledComponent], brokenRule: message });
      }
      continue;
    }
    const rendered = token.attributes.get("data-component");
    if (rendered !== undefined) {
      found.push({ module: modules[rendered as RuledComponent], brokenRule: undefined });
    }
  }
  return found;
}
