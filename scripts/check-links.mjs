#!/usr/bin/env node
// Checks every internal link and anchor of the built site (_site/, or the folder given).
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { checkLinks } from "./links.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const dir = resolve(process.argv[2] ?? join(here, "../_site"));

function htmlFiles(folder) {
  const out = [];
  for (const entry of readdirSync(folder, { withFileTypes: true })) {
    const full = join(folder, entry.name);
    if (entry.isDirectory()) out.push(...htmlFiles(full));
    else if (entry.name.endsWith(".html")) out.push(full);
  }
  return out;
}

if (!existsSync(dir)) {
  console.error("[check-links] _site/ not found; run `pnpm build` first");
  process.exit(2);
}
const at = (path) => join(dir, path);
const { problems, files, links } = checkLinks({
  pages: () =>
    htmlFiles(dir)
      .map((full) => relative(dir, full).split(sep).join("/"))
      .sort(),
  read: (path) => readFileSync(at(path), "utf8"),
  exists: (path) => existsSync(at(path)),
  isDirectory: (path) => statSync(at(path)).isDirectory(),
});
for (const p of problems) console.error(`  ${p}`);
console.log(`[check-links] ${files} pages, ${links} internal links, ${problems.length} problem(s)`);
process.exit(problems.length ? 1 : 0);
