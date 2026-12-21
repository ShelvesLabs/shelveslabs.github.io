// The UX catalog: the gallery read the other way round, by the surface a piece is drawn on, by
// whether it follows a component of the client's or is the library's own, and by the package entry
// it is imported from. Every line comes from the gallery; nothing here is written by hand.
import { entryRoute, UI_PACKAGE } from "./area.ts";
import { firstSentence } from "./entry-page.ts";
import { SURFACES, surfaceCaption } from "./surfaces.ts";
import type { GalleryEntry, GalleryFamily, Surface } from "./types.ts";

export const CATALOG = {
  key: "packages/ui/catalog/index",
  route: "/packages/ui/catalog/",
  label: "UX catalog",
};

export const CATALOG_STRINGS = {
  title: "UX catalog",
  description:
    "The pieces of @shelveslabs/ui by the place they are drawn in, by whether they follow the Steam client's own component, and by the entry to import them from.",
  intro:
    "The same pieces as [Components](/packages/ui/components/), sorted by what a plugin decides first: where the screen lives, whether the piece follows a component of the Steam client's or is the library's own design, and which entry of the package it comes from. Each name opens its page, with live samples of every state.",
  bySurface: "By surface",
  bySurfaceIntro:
    "The surfaces the samples are drawn on, at their width on the Steam Deck. A piece shows under every surface it has samples for.",
  byOrigin: "Client or own",
  byOriginIntro:
    "A piece that follows the client draws the component the host lends for it, so the client's theme reaches it, and falls back to the library's own form without it. See [The client's pieces first](/packages/ui/guides/client-pieces-first/).",
  followsClient: "Follows the client",
  clientColumns: ["Piece", "The client's component"],
  ownDesign: "The library's own design",
  byEntry: "By entry",
  byEntryIntro:
    "Each piece is imported from one entry of the package. An entry other than the main one keeps its pieces out of a bundle that does not import it.",
  noLook: "Without a look of its own",
  noLookIntro: "Providers, hooks and helpers: they draw nothing themselves and have no samples.",
};

const code = (text: string) => `\`${text}\``;
const link = (entry: GalleryEntry) => `[${code(entry.name)}](${entryRoute(entry.name)})`;
const capitalized = (text: string) => `${text[0]?.toUpperCase() ?? ""}${text.slice(1)}`;
const cell = (text: string) => text.replace(/\s+/g, " ").trim().replace(/\|/g, "\\|");

/** The order of the surfaces, as the gallery's samples use them. */
const SURFACE_ORDER = Object.keys(SURFACES) as Surface[];

/** "- **Family**: `A`, `B`" for each family that has entries in the list, in the gallery's order. */
function byFamily(families: GalleryFamily[], keep: (entry: GalleryEntry) => boolean): string {
  return families
    .map((family) => [family, family.entries.filter(keep)] as const)
    .filter(([, entries]) => entries.length > 0)
    .map(
      ([family, entries]) => `- **${capitalized(family.title)}**: ${entries.map(link).join(", ")}`,
    )
    .join("\n");
}

const drawnOn = (entry: GalleryEntry, surface: Surface) =>
  entry.panels.some((panel) => panel.surface === surface);

const hasLook = (entry: GalleryEntry) => entry.panels.length > 0;

function surfaceSection(families: GalleryFamily[]): string {
  const parts = SURFACE_ORDER.map((surface) => {
    const list = byFamily(families, (entry) => drawnOn(entry, surface));
    return list ? `### ${surfaceCaption(surface)} {#surface-${surface}}\n\n${list}` : "";
  }).filter(Boolean);
  const t = CATALOG_STRINGS;
  return [`## ${t.bySurface} {#by-surface}`, t.bySurfaceIntro, ...parts].join("\n\n");
}

function originSection(families: GalleryFamily[]): string {
  const t = CATALOG_STRINGS;
  const all = families.flatMap((family) => family.entries).filter(hasLook);
  const client = all.filter((entry) => entry.client);
  const rows = client.map((entry) => `| ${link(entry)} | ${cell(code(entry.client ?? ""))} |`);
  const table = [
    `| ${t.clientColumns.join(" | ")} |`,
    `|${t.clientColumns.map(() => "---").join("|")}|`,
    ...rows,
  ].join("\n");
  const own = byFamily(families, (entry) => hasLook(entry) && !entry.client);
  return [
    `## ${t.byOrigin} {#by-origin}`,
    t.byOriginIntro,
    `### ${t.followsClient} {#follows-client}`,
    client.length ? table : "",
    `### ${t.ownDesign} {#own-design}`,
    own,
  ]
    .filter(Boolean)
    .join("\n\n");
}

/** `.` is the package itself; `./pickers` is `@shelveslabs/ui/pickers`. */
export const importPath = (entry: string) =>
  entry === "." ? UI_PACKAGE : `${UI_PACKAGE}/${entry.replace(/^\.\//, "")}`;

function entrySection(families: GalleryFamily[]): string {
  const t = CATALOG_STRINGS;
  const all = families.flatMap((family) => family.entries);
  const entries = [...new Set(all.map((entry) => entry.entry))];
  const parts = entries.map((name) => {
    const names = all.filter((entry) => entry.entry === name).map(link);
    return `- ${code(importPath(name))}: ${names.join(", ")}`;
  });
  return [`## ${t.byEntry} {#by-entry}`, t.byEntryIntro, parts.join("\n")].join("\n\n");
}

function noLookSection(families: GalleryFamily[]): string {
  const t = CATALOG_STRINGS;
  const rows = families
    .flatMap((family) => family.entries)
    .filter((entry) => !hasLook(entry))
    .map((entry) => `- ${link(entry)}: ${firstSentence(entry.summary)}`);
  if (!rows.length) return "";
  return [`## ${t.noLook} {#no-look}`, t.noLookIntro, rows.join("\n")].join("\n\n");
}

/** The catalog page's Markdown, title included. */
export function catalogMarkdown(families: GalleryFamily[]): string {
  const t = CATALOG_STRINGS;
  return [
    `# ${t.title}`,
    t.intro,
    surfaceSection(families),
    originSection(families),
    entrySection(families),
    noLookSection(families),
  ]
    .filter(Boolean)
    .join("\n\n");
}
