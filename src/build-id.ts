import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { applyReplacements, scanHtml } from "@artifactory/design-system/html-reader";
import type { BuiltPage } from "./built-output.ts";

export const buildIdFile = "dist-worker/build-id.json";

function withBuildId(html: string, buildId: string): string {
  for (const token of scanHtml(html)) {
    if (token.kind !== "open" || token.name !== "html") continue;
    if (token.attributes.get("data-build-id") !== "") return html;
    const openTag = html.slice(token.start, token.end + 1);
    const stampedTag = openTag.replace(
      /\bdata-build-id(?:\s*=\s*(?:""|''))?(?=[\s/>])/,
      `data-build-id="${buildId}"`,
    );
    return applyReplacements(html, [{ start: token.start, end: token.end + 1, text: stampedTag }]);
  }
  return html;
}

export async function stampBuildId(
  root: string,
  outDir: string,
  pages: BuiltPage[],
): Promise<void> {
  const buildId = crypto.randomUUID();
  await Promise.all(
    pages.map(async (page) => {
      const stamped = withBuildId(page.html, buildId);
      if (stamped === page.html) return;
      page.html = stamped;
      await writeFile(join(outDir, page.file), stamped);
    }),
  );
  await mkdir(dirname(join(root, buildIdFile)), { recursive: true });
  await writeFile(join(root, buildIdFile), `${JSON.stringify(buildId)}\n`);
}
