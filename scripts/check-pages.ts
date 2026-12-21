// Every built page has one title, its canonical address and the counter, the sitemap lists the
// pages, and the samples island loads only on the components pages and the Studio's editor.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { counter } from "../src/analytics.ts";
import { AREA } from "../src/gallery/area.ts";
import { SITE } from "../src/site.ts";
import { STUDIO } from "../src/studio/route.ts";
import { builtPages, DIST, type Page } from "./built-site.ts";

// The not-found page has no address of its own.
const NOT_FOUND = "/404.html";

const count = (html: string, pattern: RegExp) => html.match(pattern)?.length ?? 0;

function counterProblem(page: Page): string | undefined {
  const snippets = count(page.html, /<script[^>]* data-goatcounter="/g);
  if (snippets === (counter ? 1 : 0)) return undefined;
  return `${snippets} counter snippets`;
}

function islandProblem(page: Page): string | undefined {
  const island = page.html.includes("<astro-island");
  const allowed = page.path.startsWith(AREA.route) || page.path.startsWith(STUDIO.app);
  return island && !allowed ? "loads an island" : undefined;
}

function canonicalProblem(page: Page): string | undefined {
  if (page.path === NOT_FOUND) return undefined;
  const canonical = `<link rel="canonical" href="${new URL(page.path, SITE.url).href}">`;
  return page.html.includes(canonical) ? undefined : "no canonical address of its own";
}

function pageProblems(page: Page): string[] {
  const titles = count(page.html, /<h1[ >]/g);
  return [
    titles === 1 ? undefined : `${titles} level-1 headings`,
    counterProblem(page),
    islandProblem(page),
    canonicalProblem(page),
  ].flatMap((problem) => (problem ? [`${page.path}: ${problem}`] : []));
}

function sitemapProblems(pages: Page[]): string[] {
  const sitemap = readFileSync(join(DIST, "sitemap.xml"), "utf8");
  const listed = new Set([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]));
  return pages
    .filter((page) => page.path !== NOT_FOUND && !listed.has(new URL(page.path, SITE.url).href))
    .map((page) => `${page.path}: not in the sitemap`);
}

// The samples' frame and the Studio's editor are drawn inside other pages, not visited on their own.
const framed = new Set([AREA.samples, STUDIO.app]);
const pages = builtPages().filter((page) => !framed.has(page.path));
const problems = [...pages.flatMap(pageProblems), ...sitemapProblems(pages)];

for (const problem of problems) console.error(problem);
console.log(`Pages: ${pages.length} checked, ${problems.length} problems.`);
process.exitCode = problems.length > 0 ? 1 : 0;
