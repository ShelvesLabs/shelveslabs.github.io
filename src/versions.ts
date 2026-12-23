// The version each package the site documents is at: the ones the site installs, to draw them or to
// read their types, and the others from src/versions.json. Renovate keeps both on the registry's.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import listed from "./versions.json" with { type: "json" };

const manifest = JSON.parse(readFileSync(join(process.cwd(), "package.json"), "utf8"));
const installed: Record<string, string> = { ...manifest.dependencies, ...manifest.devDependencies };
const DOCUMENTED = ["@shelveslabs/ui", "@deck-shelves/api", "@shelveslabs/data"];

export const VERSIONS: Readonly<Record<string, string>> = {
  ...Object.fromEntries(DOCUMENTED.map((name) => [name, installed[name] ?? ""])),
  ...listed,
};

/** The version of a package the site documents; a name it does not know fails the build. */
export function versionOf(name: string): string {
  const version = VERSIONS[name];
  if (!version) throw new Error(`No version of ${name} in package.json or src/versions.json`);
  return version;
}
