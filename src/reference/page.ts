// The Markdown of a package's reference: for each entry, its values and its types as published.
import type { Exported } from "../gallery/declarations.ts";
import { fence, membersTable } from "../gallery/entry-page.ts";
import { slugOf } from "../gallery/area.ts";

const STRINGS = {
  values: "Functions and values",
  types: "Types",
  example: "Example",
  parameters: "Parameters",
};

export interface EntryExports {
  entry: string;
  exported: Exported[];
}

const joined = (parts: string[]) => parts.filter(Boolean).join("\n\n");

const importPath = (name: string, entry: string) => (entry === "." ? name : name + entry.slice(1));

const entryId = (entry: string) => (entry === "." ? "main" : entry.slice(2));

/** A name's id on the page. */
export const idOf = (entry: string, name: string) => `${entryId(entry)}-${slugOf(name)}`;

const isType = (item: Exported) => item.kind === "type";

const linksOf = (label: string, entry: string, items: Exported[]) =>
  items.length
    ? `**${label}**: ${items.map(({ name }) => `[\`${name}\`](#${idOf(entry, name)})`).join(", ")}`
    : "";

function itemPart(entry: string, item: Exported): string {
  return joined([
    `### ${item.name} {#${idOf(entry, item.name)}}`,
    item.doc,
    item.text && fence(item.text, "ts"),
    item.members.length ? membersTable(item.members) : "",
    item.params.some((param) => param.doc) ? membersTable(item.params) : "",
    ...item.examples.map((code) => `${STRINGS.example}:\n\n${fence(code, "ts")}`),
  ]);
}

function entryPart(name: string, { entry, exported }: EntryExports): string {
  const values = exported.filter((item) => !isType(item));
  const types = exported.filter(isType);
  return joined([
    `## \`${importPath(name, entry)}\` {#${entryId(entry)}}`,
    linksOf(STRINGS.values, entry, values),
    linksOf(STRINGS.types, entry, types),
    ...[...values, ...types].map((item) => itemPart(entry, item)),
  ]);
}

/** A name exported from more than one entry is shown under the first. */
export function withoutRepeats(entries: EntryExports[]): EntryExports[] {
  const seen = new Set<string>();
  return entries.map(({ entry, exported }) => {
    const fresh = exported.filter((item) => !seen.has(item.name));
    for (const item of fresh) seen.add(item.name);
    return { entry, exported: fresh };
  });
}

export function referenceMarkdown(
  name: string,
  version: string,
  entries: EntryExports[],
  note = "",
): string {
  return joined([
    `# ${name} reference`,
    `Every function and type of \`${name}\` ${version}, as published, by the entry it is imported from.`,
    note,
    ...entries.map((each) => entryPart(name, each)),
  ]);
}
