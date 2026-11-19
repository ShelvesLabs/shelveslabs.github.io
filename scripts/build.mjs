#!/usr/bin/env node
// Builds the site into _site/. Optional arguments: the repository root and the destination.
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { assemble, readSite, writeSite } from "./site.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(process.argv[2] ?? join(here, ".."));
const out = resolve(process.argv[3] ?? join(root, "_site"));

try {
  const { files, pages, counting } = assemble(readSite(root));
  writeSite(out, files);
  const where = relative(process.cwd(), out) || out;
  console.log(`[build-site] ${pages} pages -> ${where}/ · analytics ${counting}`);
} catch (err) {
  console.error(`[build-site] ${err.message}`);
  process.exit(1);
}
