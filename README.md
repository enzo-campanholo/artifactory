<a href="https://0rwx.com">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/NamtaoProductions/0rwx.com/108078203f642cdfc03fdfdc98a0cdc1561e8fa3/static/AI-X-dark.svg">
    <img align="right" src="https://raw.githubusercontent.com/NamtaoProductions/0rwx.com/108078203f642cdfc03fdfdc98a0cdc1561e8fa3/static/AI-X-light.svg" width="40" height="40" alt="AI:X (Execute)">
  </picture>
</a>
<img src="assets/icon.svg" width="64" height="64" alt="">

# artifactory

A self-hosted platform where coding agents build interactive study artifacts from a shared design system, and one owner studies with them from any device.

You hand an agent (Claude Code or Codex) your notes, slides or a topic. It writes an artifact: numbered prose, math, code, diagrams, step-through walkthroughs and questions, all drawn by the design system. A check gates it, and the agent publishes it straight to your site. Your answers are saved per attempt, so the Library shows where you stopped and what to revisit.

## How it works

- **Artifacts:** each one is an MDX entry in `artifacts/<slug>/`, holding content and data, plus behaviour only inside a design system `Stage`. Agents create, revise and publish them with the `artifact` skill in `.claude/skills/artifact/`.
- **Site:** Astro builds every artifact, the Library, the drafts page and the design system's catalog into static pages. Math is rendered with Temml, code with Shiki and diagrams with D2. The build moves an artifact page's scripts into its `<head>` with `blocking="render"`, so in Chromium its first frame already shows the answers this device last showed.
- **Design system:** `design-system/` is the `@artifactory/design-system` package. Artifacts import only its components, listed in `design-system/COMPONENTS.md`.
- **State:** a Cloudflare Worker serves the pages and the state API, which stores answers in D1. Cloudflare Access keeps the site behind the owner's sign-in, apart from the artifacts the owner marks `public` in their frontmatter: CI opens those to anyone with the link through a second Access app with a Bypass policy, and closes them again when the mark goes. The state API never opens, so a visitor's answers stay on their page.
- **Gate:** `pnpm check` builds the site and runs every check: the artifact rules, types, lint, HTML validation, formatting, dead code and the tests. CI runs it on every push and deploys `main` when it passes.

The decisions behind this are in `docs/adr/`, and `GLOSSARY.md` defines the vocabulary.

## Development

Node 22 and pnpm. On NixOS, `nix develop` provides both.

```bash
pnpm install
pnpm dev          # the site at http://localhost:4321, with throwaway state
pnpm dev:worker   # the built site behind the Worker, a local D1 and an Access stand-in
pnpm check        # the full gate, as CI runs it (about five minutes)
```

`pnpm dev:worker` serves the site at http://localhost:8788, through the Access stand-in, with `wrangler dev` on 8787. With `DEV_WORKER_PORT` set, `wrangler dev` takes that port and the stand-in the next one, so a second checkout's `DEV_WORKER_PORT=8797 pnpm dev:worker` runs beside the first.

To start an artifact by hand, `pnpm new <slug> --subject "<Subject>" --lang <pt-BR|en>`, then follow the `artifact` skill. `CODING_STANDARDS.md` covers changes to the platform and the design system.

## Deploying your own

Your artifacts live in a private copy of this repo, which takes everything outside `artifacts/` from here. It also takes the sample artifact, `artifacts/rsa-from-scratch/`, which is public, so your site shares it too. The site runs on Cloudflare's free plans, deployed by GitHub Actions from that copy.

1. Create an empty private repository on GitHub, then fill it from this one:

   ```bash
   git clone --origin upstream https://github.com/enzo-campanholo/artifactory.git
   cd artifactory
   git remote set-url --push upstream no-push
   git remote add origin https://github.com/<you>/<your-repo>.git
   git push -u origin main
   gh repo set-default origin
   ```

   The last line makes `gh` read your copy's CI runs rather than this repo's. `gh variable` and `gh secret` ignore it and still read the `upstream` remote, so give them `-R <you>/<your-repo>`.

2. Create a D1 database named `artifactory` (`pnpm exec wrangler login`, then `pnpm exec wrangler d1 create artifactory`) and note its ID.
3. Add your domain to Cloudflare. In Zero Trust (the free plan asks for a payment method but doesn't charge), choose a team name: your team domain is `https://<team>.cloudflareaccess.com`. Create a self-hosted Access application covering the hostname you'll serve the site on, with a policy that lets only you in, and note its audience (AUD) tag. Leave its Cookie Path Attribute off, so your answers on a public artifact reach the state API, and leave Bot Fight Mode off for the zone, since it can't be scoped by path and may challenge your `/api/` calls.
4. Cache the hashed files under `/_astro/` for a year, only when they exist, so a file missing during a deploy isn't cached as missing. Open your domain in the Cloudflare dashboard, not the account home, go to Rules › Overview and choose Create rule › Response Header Transform Rule:

   - **Expression:** `(starts_with(http.request.uri.path, "/_astro/") and http.response.code eq 200)`
   - **Action:** _Set static_, header `Cache-Control`, value `public, max-age=31536000, immutable`. _Set_, not _Add_, replaces the asset server's own `Cache-Control`.

   `pnpm probe` checks the rule after every deploy while anything is public: each hashed file the first public page links answers 200 with the year-long cache, and a missing one answers 404 without `immutable`.

5. Create a Cloudflare API token from the "Edit Cloudflare Workers" template, with Account › D1 › Edit added. Create a second token with only Account › Access: Apps and Policies › Edit: CI keeps the public artifacts' Access app with it, apart from the deploy token.
6. Create a fine-grained GitHub token for your repository alone, with Contents and Workflows set to read and write.
7. In your repository's Actions settings, add the secrets `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCESS_API_TOKEN` (the Access token) and `UPSTREAM_SYNC_TOKEN` (the GitHub token), and these variables:

   | Variable                | Value                                           |
   | ----------------------- | ----------------------------------------------- |
   | `CLOUDFLARE_ACCOUNT_ID` | your Cloudflare account ID                      |
   | `ARTIFACTORY_DOMAIN`    | the hostname, such as `artifactory.example.com` |
   | `D1_DATABASE_ID`        | the D1 database ID                              |
   | `ACCESS_TEAM_DOMAIN`    | `https://<team>.cloudflareaccess.com`           |
   | `ACCESS_AUD`            | the Access application's AUD tag                |
   | `UPSTREAM_REPOSITORY`   | `enzo-campanholo/artifactory`                   |

8. Push to `main`. Until `ARTIFACTORY_DOMAIN` is set, CI only checks. Once it is, CI fills these values into `wrangler.jsonc` (`scripts/deploy-config.ts`), closes what went private (`pnpm public-access close`), applies the D1 migrations in `migrations/`, runs `wrangler deploy`, opens exactly the build's public paths (`pnpm public-access open`), and probes from outside that exactly those are open, with step 4's cache on the hashed files (`pnpm probe`). Run the same probe from your own checkout with `ARTIFACTORY_DOMAIN=<your domain> pnpm probe`. Every deploy needs the Access token, even with nothing public, and `open` stops before opening anything while your Access application's Cookie Path Attribute is on.

An artifact goes public when an agent sets `public: true` in its frontmatter at your request, on the next deploy. After the first one, open it in a private window, where you should get the visitor's page, and on a phone where you're signed in, where you should get your own page and your answers should save.

Every day, the Sync upstream workflow merges this repo's `main` into your copy and pushes it, which deploys. It stops instead when your copy differs from this repo outside `artifacts/`: make platform changes here, or in your own public fork, never in the copy.

A weekly workflow exports D1 and keeps each dump for 90 days, since the free plan restores only the last 7.

## License

[0BSD](LICENSE).
