// The version each package the site documents is at: the UI library as the site installs it, and
// the others from src/versions.json, which Renovate keeps on the registry's versions.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import listed from "./versions.json" with { type: "json" };

const manifest = JSON.parse(readFileSync(join(process.cwd(), "package.json"), "utf8"));

export const VERSIONS: Readonly<Record<string, string>> = {
  "@shelveslabs/ui": manifest.dependencies["@shelveslabs/ui"],
  ...listed,
};

/** The page of each package that says its version, by its path under src/content/pages. */
export const PAGES: Readonly<Record<string, string>> = {
  "@shelveslabs/ui": "packages/ui.md",
  "@shelveslabs/data": "packages/data.md",
  "@deck-shelves/core": "packages/deck-shelves-core.mdx",
  "@shelveslabs/quicklayer-core": "packages/quicklayer-core.md",
};

/** The version a page states in its "The version is …" sentence. */
export const statedIn = (text: string): string | undefined =>
  /The version is (\S+?)\.(?:\s|$)/.exec(text)?.[1];

/** The versions the overview's table gives, by package. */
export function tableOf(text: string): Record<string, string> {
  const rows = text.matchAll(/^\| \[`(@[^`]+)`\]\([^)]*\) \| ([^ |]+) \|/gm);
  return Object.fromEntries([...rows].map(([, name = "", version = ""]) => [name, version]));
}
