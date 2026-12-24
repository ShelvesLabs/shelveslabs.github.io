// Every internal link and asset in the built site points at a file that exists, and every
// fragment at an id on its page; so does every place the search finds.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { attributeValues, builtPages, DIST, type Page } from "./built-site.ts";

function isInternal(link: string): boolean {
  return link.startsWith("/") && !link.startsWith("//");
}

function targetFile(path: string): string {
  const file = join(DIST, decodeURIComponent(path));
  return path.endsWith("/") ? join(file, "index.html") : file;
}

function hasId(file: string, id: string): boolean {
  const html = readFileSync(file, "utf8");
  return attributeValues(html, "id").includes(decodeURIComponent(id));
}

function brokenReason(link: string, page: Page): string | undefined {
  const absolute = link.startsWith("#") ? `${page.path}${link}` : link;
  if (!isInternal(absolute)) return undefined;
  const [path = "", fragment] = absolute.split("#");
  const file = targetFile(path);
  if (!existsSync(file)) return "no such page or file";
  if (fragment && !hasId(file, fragment)) return `no id "${fragment}"`;
  return undefined;
}

const index = readFileSync(join(DIST, "search.json"), "utf8");
const searched: Page = { file: "search.json", path: "/search.json", html: "" };
const lost = (JSON.parse(index) as { to: string }[]).flatMap(({ to }) => {
  const reason = brokenReason(to, searched);
  return reason ? [`search: ${to} (${reason})`] : [];
});

const pageProblems = builtPages().flatMap((page) =>
  [...attributeValues(page.html, "href"), ...attributeValues(page.html, "src")].flatMap((link) => {
    const reason = brokenReason(link, page);
    return reason ? [`${page.path}: ${link} (${reason})`] : [];
  }),
);

const problems = [...pageProblems, ...lost];
for (const problem of problems) console.error(problem);
console.log(`Links: ${problems.length} broken.`);
process.exitCode = problems.length > 0 ? 1 : 0;
