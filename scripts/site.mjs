// Assembles the site tree in memory and reads and writes it on disk.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { counter } from "./analytics.mjs";
import { checkNav, pageOf, publishedOnly, titleOf } from "./content.mjs";
import { notFoundPage, pageHtml } from "./layout.mjs";
import { linkResolver } from "./links.mjs";
import { escapeHtml, renderMarkdown, standardDirectives } from "./markdown.mjs";
import { MARKER, robots, sitemap } from "./sitemap.mjs";

const BADGES = new Set(["verified", "community", "unverified"]);
const STATUSES = new Set(["available", "draft", "planned"]);
const CALLOUTS = ["NOTE", "TIP", "IMPORTANT", "WARNING", "CAUTION"];

/** The inline tokens the site registers: badges, and statuses labeled from the strings. */
export function siteTokens(t) {
  return {
    badge: (v) => {
      if (!BADGES.has(v)) throw new Error(`unknown badge ${v}`);
      return `<span class="badge badge-${v}">${v}</span>`;
    },
    status: (v) => {
      if (!STATUSES.has(v)) throw new Error(`unknown status ${v}`);
      return `<span class="status status-${v}">${escapeHtml(t[`status.${v}`])}</span>`;
    },
  };
}

function labelsOf(t) {
  const labels = { copy: t.copy, anchor: t.anchor };
  for (const k of CALLOUTS) labels[k] = t[`callout.${k}`];
  return labels;
}

function renderPage(page, byKey, strings) {
  try {
    return renderMarkdown(page.body, {
      resolveLink: linkResolver(page, byKey),
      labels: labelsOf(strings),
      inlineTokens: siteTokens(strings),
      directives: standardDirectives,
    });
  } catch (err) {
    // The link resolver already names the page.
    const named = err.message.startsWith(`${page.rel}: `);
    throw new Error(named ? err.message : `${page.rel}: ${err.message}`);
  }
}

/** The tree in memory: `[path, data]` in write order, the page count and the counting summary. */
export function assemble(input) {
  const { strings, site } = input;
  const {
    nav,
    pages: kept,
    live,
  } = publishedOnly(
    input.nav,
    input.pages.map(({ rel, text }) => pageOf(rel, text)),
  );
  const pages = kept.sort((a, b) => (a.rel < b.rel ? -1 : a.rel > b.rel ? 1 : 0));
  const byKey = new Map(pages.map((p) => [p.key, p]));
  checkNav({ nav, strings, pages, byKey });
  const counting = counter.render(input.analytics, {
    text: strings.analytics,
    stats: strings["analytics.stats"],
  });
  const ctx = {
    nav,
    strings,
    site,
    live,
    byKey,
    areas: input.areas ?? {},
    analytics: { snippet: counting.snippet, notice: counting.notice },
  };
  const rendered = pages.map((page) => {
    const result = renderPage(page, byKey, strings);
    page.title = titleOf(page, result.headings);
    return { page, html: result.html };
  });
  const files = input.assets.map(({ path, data }) => [path, data]);
  for (const { page, html } of rendered) {
    files.push([`${page.outDir}index.html`, pageHtml(page, html, ctx)]);
  }
  files.push(
    ["404.html", notFoundPage(ctx)],
    ["sitemap.xml", sitemap(pages, site.url)],
    ["robots.txt", robots(site.url)],
    [MARKER, ""],
  );
  return { files, pages: pages.length, counting: counting.summary };
}

const toPosix = (p) => p.split(sep).join("/");

/** A JSON file of the repository, by its path from the root; a failure names the file. */
function readJson(root, path) {
  try {
    return JSON.parse(readFileSync(join(root, path), "utf8"));
  } catch (err) {
    throw new Error(`${path}: ${err.message}`);
  }
}

/** Files under `dir` that pass `keep`, in name order; none for a missing folder. */
function filesUnder(dir, keep = () => true) {
  if (!existsSync(dir)) return [];
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...filesUnder(full, keep));
    else if (keep(entry.name)) out.push(full);
  }
  return out.sort();
}

/** Everything the build reads from a repository root. */
export function readSite(root) {
  const pagesDir = join(root, "content", "en");
  const assetsDir = join(root, "assets");
  let analytics = null;
  try {
    analytics = readJson(root, "analytics.json");
  } catch {}
  return {
    nav: readJson(root, "content/nav.json"),
    strings: readJson(root, "content/strings.json"),
    site: readJson(root, "content/site.json"),
    pages: filesUnder(pagesDir, (name) => name.endsWith(".md")).map((full) => ({
      rel: toPosix(relative(pagesDir, full)),
      text: readFileSync(full, "utf8"),
    })),
    assets: filesUnder(assetsDir).map((full) => ({
      path: toPosix(relative(root, full)),
      data: readFileSync(full),
    })),
    analytics,
  };
}

/** Empties `out` and writes the files, `[path, data]` each. */
export function writeSite(out, files) {
  rmSync(out, { recursive: true, force: true });
  for (const [path, data] of files) {
    const full = join(out, path);
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, data);
  }
}
