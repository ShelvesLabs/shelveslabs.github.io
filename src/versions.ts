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

/** The version of a package the site documents; a name it does not know fails the build. */
export function versionOf(name: string): string {
  const version = VERSIONS[name];
  if (!version) throw new Error(`No version of ${name} in package.json or src/versions.json`);
  return version;
}
