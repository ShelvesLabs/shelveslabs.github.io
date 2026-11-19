#!/usr/bin/env node
// Serves _site/ (or the folder given) on localhost:4173; PORT overrides it, 0 picks a free one.
// Run alone over a folder with no built tree, it exits with the checker's status 2.
import { existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const SITE = resolve(process.argv[2] ?? join(here, "../_site"));
const NOT_FOUND = join(SITE, "404.html");
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".xml": "application/xml",
  ".txt": "text/plain",
};
const port = Number(process.env.PORT || 4173);

/** The file a request names inside the tree, or null when its address cannot be decoded. */
function fileOf(url) {
  let path;
  try {
    path = decodeURIComponent(new URL(url, "http://x").pathname);
  } catch {
    return null;
  }
  const file = join(SITE, normalize(path).replace(/^(\.\.[/\\])+/, ""));
  return existsSync(file) && statSync(file).isDirectory() ? join(file, "index.html") : file;
}

if (!existsSync(join(SITE, "index.html"))) {
  console.error(`[preview] no built site in ${SITE}: run \`pnpm run build\` first`);
  process.exit(2);
}

/** A short plain-text reply, for what the tree cannot answer. */
function plain(res, status, text) {
  res.writeHead(status, {
    "content-type": "text/plain; charset=utf-8",
    "cache-control": "no-store",
  });
  res.end(`${text}\n`);
}

const server = createServer((req, res) => {
  const file = fileOf(req.url);
  const found = file !== null && existsSync(file);
  const served = found ? file : NOT_FOUND;
  if (!found && !existsSync(NOT_FOUND)) return plain(res, 404, "Not found");
  let body;
  try {
    body = readFileSync(served);
  } catch (error) {
    console.error(`[preview] could not read ${served}: ${error.message}`);
    return plain(res, 500, "Could not read this file from the built site");
  }
  res.writeHead(found ? 200 : 404, {
    "content-type": TYPES[extname(served)] || "application/octet-stream",
    "cache-control": "no-store",
  });
  res.end(body);
});
server.listen(port, () => console.log(`[preview] http://localhost:${server.address().port}/`));
