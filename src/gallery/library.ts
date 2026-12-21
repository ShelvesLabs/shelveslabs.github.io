// The library as the build reads it: the installed package for its declarations, and its gallery.
import { readFileSync, realpathSync } from "node:fs";
import { join } from "node:path";
import { UI_PACKAGE } from "./area.ts";
import { declarationReader } from "./declarations.ts";
import { entryMarkdown } from "./entry-page.ts";
import type { Choice, GalleryFamily } from "./types.ts";

const galleries = import.meta.glob<{ FAMILIES: GalleryFamily[] }>(
  "../../.ui-gallery/gallery/index.ts",
  { eager: true },
);

const packageDir = realpathSync(join(process.cwd(), "node_modules", UI_PACKAGE));

function readFamilies(): GalleryFamily[] {
  const [gallery] = Object.values(galleries);
  if (gallery) return gallery.FAMILIES;
  const { version } = JSON.parse(readFileSync(join(packageDir, "package.json"), "utf8"));
  throw new Error(`.ui-gallery/gallery is missing: clone the ui repository at v${version} there`);
}

export const families = readFamilies();

const reader = declarationReader(packageDir);

/** The provider props the samples can be switched to, with the values the types allow. */
export const choices: Choice[] = [
  { key: "density", legend: "Density", values: reader.literals("ShDensity"), initial: "native" },
  { key: "look", legend: "Look", values: reader.literals("ShLook"), initial: "client" },
];

// Read in the gallery's order, once: the order the compiler meets the types in is the order it
// lists the members of a union.
const pages = new Map(
  families.flatMap((family) =>
    family.entries.map((entry) => [entry.name, entryMarkdown(entry, reader.describe, family)]),
  ),
);

/** The Markdown of an entry's page. */
export const entryPage = (name: string) => pages.get(name) ?? "";
