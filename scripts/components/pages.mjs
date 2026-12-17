// The Markdown of the components area: an index of the families and one page per gallery entry,
// written from the gallery and the published declarations. The site renders them like any page.
import { UI_PACKAGE } from "./source.mjs";
import { surfaceCaption } from "./surfaces.mjs";

export const AREA = "components";
export const FOLDER = "packages/ui/components";
export const STAGE = "assets/components/stage.html";

/** `ShToggleRow` -> `sh-toggle-row`, the page's address in the area. */
export function slugOf(name) {
  return name
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/([A-Z])([A-Z][a-z])/g, "$1-$2")
    .toLowerCase();
}

const capitalized = (text) => text[0].toUpperCase() + text.slice(1);

/** The first sentence of a summary, for its card in the index. */
export const firstSentence = (text) => /^[\s\S]*?\.(?=\s+[A-Z`]|$)/.exec(text.trim())?.[0] ?? text;
const oneLine = (text) => text.replace(/\s+/g, " ").trim();
const code = (text) => (text.includes("`") ? `\`\` ${text} \`\`` : `\`${text}\``);
const cell = (text) => oneLine(text).replace(/\|/g, "\\|");

function fence(text, lang) {
  const longest = Math.max(2, ...(text.match(/`+/g) ?? []).map((marks) => marks.length));
  const ticks = "`".repeat(longest + 1);
  return `${ticks}${lang}\n${text}\n${ticks}`;
}

const frontMatter = (fields) =>
  `---\n${Object.entries(fields)
    .map(([key, value]) => `${key}: ${oneLine(value)}`)
    .join("\n")}\n---`;

function importsOf(described) {
  const byEntry = new Map();
  for (const { name, entry } of described)
    byEntry.set(entry, [...(byEntry.get(entry) ?? []), name]);
  return [...byEntry]
    .map(([entry, names]) => {
      const from = entry === "." ? UI_PACKAGE : `${UI_PACKAGE}/${entry.slice(2)}`;
      return `import { ${[...new Set(names)].sort().join(", ")} } from "${from}";`;
    })
    .join("\n");
}

function membersTable(members, t) {
  const head = ["name", "type", "optional", "default", "text"].map((k) => t[`components.${k}`]);
  const rows = members.map(
    (m) =>
      `| ${code(m.name)} | ${cell(code(m.type))} | ${m.optional ? t["components.yes"] : ""} | ${cell(m.defaultValue)} | ${cell(m.doc)} |`,
  );
  return [`| ${head.join(" | ")} |`, "| --- | --- | --- | --- | --- |", ...rows].join("\n");
}

function typeBlock(type, level, t) {
  const body = type.members.length ? membersTable(type.members, t) : fence(type.text, "ts");
  return [`${level} ${type.name}`, type.doc, body].filter(Boolean).join("\n\n");
}

function typesPart(types, level, t) {
  if (!types.length) return "";
  const blocks = types.map((type) => typeBlock(type, `${level}#`, t));
  return [`${level} ${t["components.types"]}`, ...blocks].join("\n\n");
}

function propsPart(described, level, t) {
  const table = described.props.length ? membersTable(described.props, t) : t["components.noProps"];
  return [`${level} ${t["components.props"]}`, table].join("\n\n");
}

function signaturePart(described, level, t) {
  const params = described.params.length
    ? [`${level}# ${t["components.parameters"]}`, membersTable(described.params, t)]
    : [];
  return [
    `${level} ${t["components.signature"]}`,
    fence(described.signature, "ts"),
    ...params,
  ].join("\n\n");
}

/** The props of a component, or the signature of anything else, with the types they name. */
function apiPart(described, level, t) {
  const own = described.component
    ? propsPart(described, level, t)
    : signaturePart(described, level, t);
  return [own, typesPart(described.types, `${level}#`, t)].filter(Boolean).join("\n\n");
}

const choiceLine = (choice, t) =>
  `choice: ${choice.key} | ${t[`components.${choice.key}`]} | ${choice.values.join(" ")} | ${choice.initial}`;

function samplesPart(entry, family, t, choices) {
  if (!entry.panels.length) return "";
  const panels = entry.panels.map((p) => `- ${surfaceCaption(p.surface)}: ${p.states.join("; ")}`);
  return [
    `## ${t["components.samples"]} {#samples}`,
    "::: samples",
    `family: ${family.id}`,
    `entry: ${entry.name}`,
    `title: ${t["components.samplesOf"]} ${entry.name}`,
    `stage: /${STAGE}`,
    ...choices.map((choice) => choiceLine(choice, t)),
    ...panels,
    ":::",
  ].join("\n");
}

function usagePart(entry, described, t) {
  const examples = [
    ...entry.examples,
    ...described.examples.map((example) => ({ title: t["components.example"], code: example })),
  ];
  if (!examples.length) return "";
  const blocks = examples.map((e) => `### ${e.title}\n\n${fence(e.code, "tsx")}`);
  return [`## ${t["components.usage"]} {#usage}`, ...blocks].join("\n\n");
}

function withPart(others, t) {
  if (!others.length) return "";
  const blocks = others.map((d) =>
    [`### ${d.name} {#${slugOf(d.name)}}`, d.doc, apiPart(d, "####", t)]
      .filter(Boolean)
      .join("\n\n"),
  );
  return [`## ${t["components.with"]} {#with}`, ...blocks].join("\n\n");
}

/**
 * The page of one gallery entry; `describe` reads a name's declarations, and `choices` are the
 * provider props its samples can be switched to, each with the values the types allow.
 */
export function entryPage(entry, family, describe, t, choices = []) {
  const main = describe(entry.name, entry.entry);
  const others = [
    ...entry.with.map((name) => describe(name, entry.entry)),
    ...entry.parts.map((part) => describe(part.name, part.entry)),
  ];
  const sections = [
    frontMatter({ nav: entry.name, description: entry.summary.replace(/`/g, ""), area: AREA }),
    `# ${entry.name}`,
    entry.summary,
    fence(importsOf([main, ...others]), "tsx"),
    oneLine(main.doc) === oneLine(entry.summary) ? "" : main.doc,
    samplesPart(entry, family, t, choices),
    apiPart(main, "##", t),
    usagePart(entry, main, t),
    withPart(others, t),
  ];
  return `${sections.filter(Boolean).join("\n\n")}\n`;
}

/** The area's index: each family with a card per entry. */
export function indexPage(families, t) {
  const blocks = families.map((family) => {
    const cards = family.entries.map(
      (e) => `- [${e.name}](${slugOf(e.name)}.md): ${oneLine(firstSentence(e.summary))}`,
    );
    return [
      `## ${capitalized(family.title)} {#${family.id}}`,
      family.summary,
      "::: cards",
      ...cards,
      ":::",
    ].join("\n\n");
  });
  const head = frontMatter({
    nav: t["components.nav"],
    description: t["components.description"],
    area: AREA,
  });
  return `${[head, `# ${t["components.title"]}`, t["components.intro"], ...blocks].join("\n\n")}\n`;
}

/** The list the area's sidebar filters: families in order, each entry with the words that match
 * it. */
export function areaGroups(families) {
  return families.map((family) => ({
    id: family.id,
    title: capitalized(family.title),
    items: family.entries.map((e) => ({
      key: `${FOLDER}/${slugOf(e.name)}`,
      label: e.name,
      terms: [e.name, ...e.with, ...e.parts.map((part) => part.name)].join(" ").toLowerCase(),
    })),
  }));
}
