import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

export const DIST = "dist";

export interface Page {
  file: string;
  path: string;
  html: string;
}

function urlPath(file: string): string {
  const rel = relative(DIST, file).split(sep).join("/");
  return `/${rel.replace(/(^|\/)index\.html$/, "$1")}`;
}

/** Every file under `dist`, as paths that include `dist/`. */
export function builtFiles(dir = DIST): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? builtFiles(path) : [path];
  });
}

/** Every built HTML page with the URL path it is served at. */
export function builtPages(): Page[] {
  return builtFiles()
    .filter((file) => file.endsWith(".html"))
    .map((file) => ({ file, path: urlPath(file), html: readFileSync(file, "utf8") }));
}

/** The values of one attribute across a page, in document order. */
export function attributeValues(html: string, name: string): string[] {
  const pattern = new RegExp(`\\s${name}="([^"]*)"`, "g");
  return [...html.matchAll(pattern)].map((match) => match[1] ?? "");
}
