import { getContainerRenderer } from "@astrojs/mdx/container-renderer";
import { experimental_AstroContainer } from "astro/container";
import { loadRenderers } from "astro:container";
const container = await experimental_AstroContainer.create({
  renderers: await loadRenderers([getContainerRenderer()]),
});

type Fixture = Parameters<typeof container.renderToString>[0];

// The page's own scripts load the elements, which the test file imports instead.
export async function renderQuestion(
  fixture: Fixture,
  props: Record<string, unknown> = {},
): Promise<DocumentFragment> {
  const template = document.createElement("template");
  template.innerHTML = (await container.renderToString(fixture, { props })).replaceAll(
    /<script\b[\s\S]*?<\/script>/g,
    "",
  );
  return template.content;
}

export async function mountQuestion(
  fixture: Fixture,
  props: Record<string, unknown> = {},
): Promise<void> {
  // Through a template, so each element connects with its children already in place.
  document.body.replaceChildren(await renderQuestion(fixture, props));
}
