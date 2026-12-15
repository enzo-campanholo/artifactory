import { afterEach, beforeEach } from "vitest";
import { builtinEnvironments } from "vitest/runtime";

// A store and the Library statuses listen to their page's window for as long as it lives, so each
// test opens a page of its own and closes it when it ends: a store an earlier test started can't
// load on a later test's events.
//
// The test files run in node, which Astro needs to render a question, and this file installs every
// page: Vitest's happy-dom environment keeps one window for the whole file, and installing another
// over it would leave every global it already set on the old window.
const happyDom = builtinEnvironments["happy-dom"];

// The elements a test file imports define themselves once, on the page they load in, so each later
// page defines them again.
const elements = new Map<string, CustomElementConstructor>();

async function openPage() {
  const page = await happyDom.setup(globalThis, {});
  for (const [name, element] of elements) customElements.define(name, element);
  const define = customElements.define.bind(customElements);
  customElements.define = (name, element, options) => {
    elements.set(name, element);
    define(name, element, options);
  };
  return page;
}

// The page the test file's imports load in, until its first test opens its own.
let page: Awaited<ReturnType<typeof openPage>> | undefined = await openPage();

beforeEach(async () => {
  await page?.teardown(globalThis);
  page = await openPage();
});

afterEach(async () => {
  await page?.teardown(globalThis);
  page = undefined;
});
