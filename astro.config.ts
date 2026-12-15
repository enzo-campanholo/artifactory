import { catalog } from "@artifactory/design-system/catalog";
import { stageBuilds } from "@artifactory/design-system/stage-builds";
import mdx from "@astrojs/mdx";
import { defineConfig } from "astro/config";
import { builtOutput } from "./src/built-output.ts";
import { richContent } from "./src/rich-content.ts";

const sharedCore =
  /\/design-system\/src\/(?:http-library-transport|keep-fresh|notice-source|kept-library|revisit|question-markers|go-to|page-language)\.ts$/;
const artifactCore =
  /\/design-system\/src\/(?:artifact-start|http-transports|state|kept-state|saved-state|scoring|question-answer|question-element|text-question-element|attempt-labels|dates)\.ts$/;

export default defineConfig({
  output: "static",
  prerenderConflictBehavior: "error",
  integrations: [builtOutput(), richContent(), mdx(), catalog(), stageBuilds()],
  vite: {
    build: {
      // Vite's 4 KB default would base64-inline small WOFF2 subsets, cyrillic-ext ones no page uses
      // among them, into render-blocking CSS. Fonts stay files; every other asset keeps the default.
      assetsInlineLimit: (file) => (/\.woff2?$/.test(file) ? false : undefined),
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              { name: "shared-core", test: sharedCore, priority: 20 },
              { name: "artifact-core", test: artifactCore, priority: 10 },
            ],
          },
        },
      },
    },
  },
});
