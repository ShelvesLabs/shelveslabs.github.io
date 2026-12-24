// Splits a page's Markdown into the places the search finds: its title and each heading with the
// text under it.
import { slugify } from "../markdown/slug.ts";
import type { Place } from "./find.ts";

const TITLE = /^# .+$/m;
const HEADING = /^#{2,4} (.+?)(?: \{#([\w-]+)\})?$/m;
const FENCE = /^```[\s\S]*?^```$/gm;

/** Markdown as plain text: no tags, no table rules, links and marks reduced to their words. */
export function textOf(markdown: string): string {
  return markdown
    .replace(/^\|[-:| ]+\|$/gm, "")
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/ (?:href|title|type|plugin|of|primary)(?:="[^"]*")?(?=[^<]*>)/g, "")
    .replace(/<\/?[A-Za-z][^>`]*>/g, " ")
    .replace(/[`*]/g, "")
    .replace(/\|/g, " ")
    .replace(/^\s*(?:[-\d]+\.?|>) /gm, "")
    .replace(/\s+/g, " ")
    .trim();
}

function placeOf(route: string, page: string, part: string): Place {
  const [heading, title = "", id] = HEADING.exec(part) ?? [];
  const to = heading ? `${route}#${id ?? slugify(title)}` : route;
  return { to, page, heading: textOf(title), text: textOf(part.replace(HEADING, "")) };
}

export function placesOf(route: string, page: string, markdown: string): Place[] {
  return markdown
    .replace(FENCE, "")
    .replace(TITLE, "")
    .split(/^(?=#{2,4} )/m)
    .map((part) => placeOf(route, page, part));
}
