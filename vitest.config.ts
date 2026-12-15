import { cloudflareTest, readD1Migrations } from "@cloudflare/vitest-plugin";
import type { AstroInlineConfig } from "astro";
import { getViteConfig } from "astro/config";
import { defineConfig } from "vitest/config";
import astroConfig from "./astro.config.ts";
import { accessCerts, createAccessKeys } from "./scripts/access-keys.ts";
import { seamFolders } from "./scripts/check/seams.ts";

const workerSeam = "tests/worker";
const storeSeam = "tests/store";
const accessTeamDomain = "https://artifactory-test.cloudflareaccess.com";

// getViteConfig runs every integration's setup as `astro dev`. built-output's would delete the
// failures a build in progress in this checkout has reported, and it renders nothing, so it stays
// out.
const renderingConfig: AstroInlineConfig = {
  ...astroConfig,
  configFile: false,
  integrations: (astroConfig.integrations ?? []).filter(
    (integration) => !(integration && "name" in integration && integration.name === "built-output"),
  ),
};

export default defineConfig({
  test: {
    passWithNoTests: true,
    // Fixture checks run Astro builds, Vite servers and ESLint in separate sibling scopes under
    // artifactory-heavy.slice. Keeping Vitest on two workers keeps total slice memory comfortably
    // within the machine's RAM and avoids swap thrashing.
    maxWorkers: 2,
    projects: [
      {
        test: {
          name: "node",
          include: seamFolders
            .filter((folder) => folder !== workerSeam && folder !== storeSeam)
            .map((folder) => `${folder}/**/*.test.ts`),
        },
      },
      // The question tests render the design system's components as the build does.
      getViteConfig(
        {
          test: {
            name: "store",
            include: [`${storeSeam}/**/*.test.ts`],
            setupFiles: [`${storeSeam}/page-per-test.ts`],
          },
        },
        renderingConfig,
      ),
      {
        resolve: {
          alias: {
            "build-id": `${import.meta.dirname}/${workerSeam}/build-id.json`,
            "question-manifest": `${import.meta.dirname}/${workerSeam}/question-manifest.json`,
          },
        },
        plugins: [
          cloudflareTest(async () => {
            const accessKeys = await createAccessKeys("test-key");
            const unpublishedKeys = await createAccessKeys("test-key");
            return {
              wrangler: { configPath: "./wrangler.jsonc" },
              miniflare: {
                bindings: {
                  ACCESS_TEAM_DOMAIN: accessTeamDomain,
                  ACCESS_AUD: "artifactory-test-audience",
                  TEST_ACCESS_KEYS: JSON.stringify(accessKeys),
                  TEST_UNPUBLISHED_ACCESS_KEYS: JSON.stringify(unpublishedKeys),
                  TEST_MIGRATIONS: await readD1Migrations("migrations"),
                },
                outboundService: (request: Request) =>
                  request.url === `${accessTeamDomain}/cdn-cgi/access/certs`
                    ? Response.json(accessCerts(accessKeys))
                    : new Response(null, { status: 404 }),
              },
            };
          }),
        ],
        test: {
          name: "worker",
          include: [`${workerSeam}/**/*.test.ts`],
        },
      },
    ],
  },
});
