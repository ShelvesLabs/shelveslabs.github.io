// The published pages with their titles and addresses, read once per build.
import { type CollectionEntry, getCollection, render } from "astro:content";
import { AREA } from "./gallery/area.ts";
import { CATALOG } from "./gallery/catalog.ts";
import { checkNav, isHeld, routeOf } from "./nav.ts";
import { STUDIO } from "./studio/route.ts";

export interface PageLink {
  route: string;
  label: string;
}

export interface Page extends PageLink {
  key: string;
  title: string;
  entry: CollectionEntry<"pages">;
}

interface Heading {
  depth: number;
  text: string;
}

/** The front matter's title, or the text of the page's only level-1 heading. */
export function titleOf(file: string, given: string | undefined, headings: Heading[]): string {
  const titles = headings.filter((heading) => heading.depth === 1);
  if (titles.length !== 1) throw new Error(`${file}: needs one # title, has ${titles.length}`);
  return given ?? titles[0]?.text ?? "";
}

async function pageOf(entry: CollectionEntry<"pages">): Promise<Page> {
  const { headings } = await render(entry);
  const title = titleOf(entry.filePath ?? entry.id, entry.data.title, headings);
  return { key: entry.id, route: routeOf(entry.id), title, label: entry.data.nav ?? title, entry };
}

async function load(): Promise<Page[]> {
  const entries = await getCollection("pages", (entry) => !isHeld(entry.id));
  const pages = await Promise.all(entries.map(pageOf));
  checkNav(new Set([...pages.map((page) => page.key), AREA.key, CATALOG.key, STUDIO.key]));
  return pages;
}

let loaded: Promise<Page[]> | undefined;

export function publishedPages(): Promise<Page[]> {
  loaded ??= load();
  return loaded;
}

/** Every page the sidebars and the footer can link to, by key. */
export async function pageLinks(): Promise<Map<string, PageLink>> {
  const pages = await publishedPages();
  const links = new Map<string, PageLink>(pages.map((page) => [page.key, page]));
  return links
    .set(AREA.key, { route: AREA.route, label: AREA.label })
    .set(CATALOG.key, { route: CATALOG.route, label: CATALOG.label })
    .set(STUDIO.key, { route: STUDIO.route, label: STUDIO.label });
}
