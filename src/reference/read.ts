// The references as the build reads them, once: from the installed packages' declarations.
import { realpathSync } from "node:fs";
import { join } from "node:path";
import { declarationReader } from "../gallery/declarations.ts";
import type { Place } from "../search/find.ts";
import { textOf } from "../search/places.ts";
import { REFERENCES } from "./packages.ts";
import { type EntryExports, idOf, withoutRepeats } from "./page.ts";

function read(name: string): EntryExports[] {
  const reader = declarationReader(realpathSync(join(process.cwd(), "node_modules", name)));
  return withoutRepeats(
    reader.entries.map((entry) => ({ entry, exported: reader.exportsOf(entry) })),
  );
}

const entries = new Map(REFERENCES.map((page) => [page.package, read(page.package)]));

export const entriesOf = (name: string): EntryExports[] => entries.get(name) ?? [];

/** Every name of the references, for the search. */
export const referencePlaces = (): Place[] =>
  REFERENCES.flatMap((page) =>
    entriesOf(page.package).flatMap(({ entry, exported }) =>
      exported.map(({ name, doc }) => ({
        to: `${page.route}#${idOf(entry, name)}`,
        page: page.package,
        heading: name,
        text: textOf(doc),
      })),
    ),
  );
