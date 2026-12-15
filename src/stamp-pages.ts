import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { BuiltPage } from "./built-output.ts";

// Every write step updates `page.html` in memory, so stamping reuses it without re-reading disk.
export async function stampPages(
  outDir: string,
  pages: BuiltPage[],
  placeholder: string | RegExp,
  stamp: (page: BuiltPage) => string,
): Promise<void> {
  await Promise.all(
    pages.map(async (page) => {
      const stamped = page.html.replace(placeholder, () => stamp(page));
      if (stamped === page.html) return;
      page.html = stamped;
      await writeFile(join(outDir, page.file), stamped);
    }),
  );
}
