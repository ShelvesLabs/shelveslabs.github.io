// The Markdown of one gallery entry's page, written from the gallery and the published
// declarations. The samples are drawn by an island where `SAMPLES` stands.
import { AREA_STRINGS as t, entryRoute, slugOf, UI_PACKAGE } from "./area.ts";
import type { Described, Member, NamedType } from "./declarations.ts";
import type { GalleryEntry, GalleryFamily } from "./types.ts";

export const SAMPLES = "<!--samples-->";

const oneLine = (text: string) => text.replace(/\s+/g, " ").trim();
const code = (text: string) => (text.includes("`") ? `\`\` ${text} \`\`` : `\`${text}\``);
const cell = (text: string) => oneLine(text).replace(/\|/g, "\\|");
const joined = (parts: string[]) => parts.filter(Boolean).join("\n\n");

/** A fence longer than any run of backticks in the text. */
export function fence(text: string, lang: string): string {
  const longest = Math.max(2, ...(text.match(/`+/g) ?? []).map((marks) => marks.length));
  const ticks = "`".repeat(longest + 1);
  return `${ticks}${lang}\n${text}\n${ticks}`;
}

function importsOf(described: Described[]): string {
  const byEntry = new Map<string, Set<string>>();
  for (const { name, entry } of described) {
    byEntry.set(entry, (byEntry.get(entry) ?? new Set()).add(name));
  }
  return [...byEntry]
    .map(([entry, names]) => {
      const from = entry === "." ? UI_PACKAGE : `${UI_PACKAGE}/${entry.slice(2)}`;
      return `import { ${[...names].sort().join(", ")} } from "${from}";`;
    })
    .join("\n");
}

/** The members as a table that keeps unions in one cell. */
export function membersTable(members: Member[]): string {
  const rows = members.map(
    (m) =>
      `| ${code(m.name)} | ${cell(code(m.type))} | ${m.optional ? t.yes : ""} | ${cell(m.defaultValue)} | ${cell(m.doc)} |`,
  );
  return [`| ${t.columns.join(" | ")} |`, "| --- | --- | --- | --- | --- |", ...rows].join("\n");
}

function typeBlock(type: NamedType, level: string): string {
  const body = type.members.length ? membersTable(type.members) : fence(type.text, "ts");
  return joined([`${level} ${type.name}`, type.doc, body]);
}

function typesPart(types: NamedType[], level: string): string {
  if (!types.length) return "";
  return joined([`${level} ${t.types}`, ...types.map((type) => typeBlock(type, `${level}#`))]);
}

function ownPart(described: Described, level: string): string {
  if (described.component) {
    const table = described.props.length ? membersTable(described.props) : t.noProps;
    return joined([`${level} ${t.props}`, table]);
  }
  const params = described.params.length
    ? [`${level}# ${t.parameters}`, membersTable(described.params)]
    : [];
  return joined([`${level} ${t.signature}`, fence(described.signature, "ts"), ...params]);
}

/** The props of a component, or the signature of anything else, with the types they name. */
function apiPart(described: Described, level: string): string {
  return joined([ownPart(described, level), typesPart(described.types, `${level}#`)]);
}

function usagePart(entry: GalleryEntry, described: Described): string {
  const examples = [
    ...entry.examples,
    ...described.examples.map((example) => ({ title: t.example, code: example })),
  ];
  if (!examples.length) return "";
  const blocks = examples.map((e) => `### ${e.title}\n\n${fence(e.code, "tsx")}`);
  return joined([`## ${t.usage} {#usage}`, ...blocks]);
}

function withPart(others: Described[]): string {
  if (!others.length) return "";
  const blocks = others.map((d) =>
    joined([`### ${d.name} {#${slugOf(d.name)}}`, d.doc, apiPart(d, "####")]),
  );
  return joined([`## ${t.with} {#with}`, ...blocks]);
}

/** The other entries of the entry's family, each with its link and the first sentence of its summary. */
function relatedPart(entry: GalleryEntry, family: GalleryFamily | undefined): string {
  const others = family?.entries.filter((other) => other.name !== entry.name) ?? [];
  if (!others.length) return "";
  const items = others.map(
    (other) =>
      `- [${code(other.name)}](${entryRoute(other.name)}): ${firstSentence(other.summary)}`,
  );
  return joined([`## ${t.related} {#related}`, items.join("\n")]);
}

const samplesPart = (entry: GalleryEntry) =>
  entry.panels.length ? `## ${t.samples} {#samples}\n\n${SAMPLES}` : "";

/**
 * The page of one entry; `describe` reads a name from the published declarations, and the family,
 * when given, links the entry's neighbours at the end.
 */
export function entryMarkdown(
  entry: GalleryEntry,
  describe: (name: string, entry: string) => Described,
  family?: GalleryFamily,
): string {
  const main = describe(entry.name, entry.entry);
  const others = [
    ...(entry.with ?? []).map((name) => describe(name, entry.entry)),
    ...(entry.parts ?? []).map((part) => describe(part.name, part.entry)),
  ];
  return joined([
    `# ${entry.name}`,
    entry.summary,
    fence(importsOf([main, ...others]), "tsx"),
    oneLine(main.doc) === oneLine(entry.summary) ? "" : main.doc,
    samplesPart(entry),
    apiPart(main, "##"),
    usagePart(entry, main),
    withPart(others),
    relatedPart(entry, family),
  ]);
}

/** The first sentence of a summary, for its card in the index. */
export const firstSentence = (text: string) =>
  oneLine(/^[\s\S]*?\.(?=\s+[A-Z`]|$)/.exec(text.trim())?.[0] ?? text);
