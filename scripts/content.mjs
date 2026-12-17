// The page model and the navigation rules; `content/` at the root is their data.

const FOOTER = "footer";

/** Splits a `---` front matter block of `key: value` lines from the body. */
export function parseFrontmatter(src) {
  const text = src.replace(/^﻿/, "").replace(/\r\n?/g, "\n");
  const m = /^---\n([\s\S]*?)\n---\n?/.exec(text);
  if (!m) return { data: {}, body: text };
  const data = {};
  for (const line of m[1].split("\n")) {
    const kv = /^([A-Za-z][\w-]*):\s*(.*)$/.exec(line);
    if (kv) data[kv[1]] = kv[2].replace(/^"(.*)"$/, "$1");
  }
  return { data, body: text.slice(m[0].length) };
}

/** `developers/concepts.md` -> `developers/concepts/`; an index page is its folder. */
export function routeOf(rel) {
  const key = rel.replace(/\.md$/, "");
  if (key === "index") return "";
  if (key.endsWith("/index")) return key.slice(0, -"index".length);
  return `${key}/`;
}

/** The page model of one Markdown file: its path, key, route, front matter and body. */
export function pageOf(rel, text) {
  const { data, body } = parseFrontmatter(text);
  return { rel, key: rel.replace(/\.md$/, ""), outDir: routeOf(rel), data, body };
}

/**
 * Keeps the sections `nav.published` lists and drops the others with their pages. Without that
 * list everything is published. The pages left must not link to a dropped one.
 */
export function publishedOnly(nav, pages) {
  const { published, ...rest } = nav;
  if (!published) return { nav, pages, live: null };
  const live = new Set(published);
  const kept = Object.fromEntries(
    Object.entries(rest).filter(([key]) => key === FOOTER || live.has(key)),
  );
  const folder = (page) => page.key.split("/")[0];
  const held = (page) =>
    page.key.includes("/") && Object.hasOwn(rest, folder(page)) && !live.has(folder(page));
  return { nav: kept, pages: pages.filter((page) => !held(page)), live };
}

/** The navigation sections: every key of the navigation except the footer. */
export function sectionsOf(nav) {
  return Object.keys(nav).filter((key) => key !== FOOTER);
}

/** The section a page belongs to (its first folder, when the navigation has it), or null. */
export function sectionOf(page, nav) {
  const i = page.key.indexOf("/");
  if (i === -1) return null;
  const section = page.key.slice(0, i);
  return section !== FOOTER && Object.hasOwn(nav, section) ? section : null;
}

/** The front matter's title, or the text of the page's only level-1 heading. */
export function titleOf(page, headings) {
  const h1 = headings.filter((h) => h.level === 1);
  if (h1.length === 0) throw new Error(`${page.rel}: missing a # title`);
  if (h1.length > 1) throw new Error(`${page.rel}: more than one # title`);
  return page.data.title || h1[0].text;
}

/** The label the navigation shows for a page. */
export function labelOf(page) {
  return page.data.nav || page.title;
}

/** The page keys of a section in navigation order. */
export function navOrder(nav, section) {
  return nav[section].flatMap((g) => g.pages);
}

function requirePage(byKey, key) {
  if (!byKey.has(key)) throw new Error(`nav.json lists ${key}, missing in content/en/`);
}

/** Every page a section lists exists, and every page under the section's folder is listed. */
function checkSection(nav, section, pages, byKey) {
  const listed = new Set(navOrder(nav, section));
  for (const key of listed) requirePage(byKey, key);
  for (const page of pages) {
    // An area's pages are reached through its own list, so the navigation lists only its index.
    if (sectionOf(page, nav) === section && !listed.has(page.key) && !page.data.area)
      throw new Error(`content/en/${page.rel} is not listed in nav.json`);
  }
}

/** Fails when the navigation and the pages disagree, or when a footer label has no string. */
export function checkNav({ nav, strings, pages, byKey }) {
  for (const section of sectionsOf(nav)) checkSection(nav, section, pages, byKey);
  const footer = nav[FOOTER].guides;
  for (const key of [...footer.map((link) => link.page), "index"]) {
    requirePage(byKey, key);
  }
  for (const link of footer) {
    if (!Object.hasOwn(strings, link.label))
      throw new Error(`nav.json footer label ${link.label} is missing in strings.json`);
  }
}
