// Page chrome and the not-found page. Every value from the content is escaped once, here; the
// counting snippet and notice arrive as text. `assets/site.js` is this feature's client script.
import { labelOf, navOrder, sectionOf } from "./content.mjs";
import { relUrl } from "./links.mjs";
import { escapeHtml } from "./text.mjs";

const GUIDES = "developers";
// The top bar's own sections: the section folder and the string of its link.
const TOP_SECTIONS = [
  [GUIDES, "nav.developers"],
  ["packages", "nav.packages"],
  ["deck-shelves", "nav.deckShelves"],
  ["quicklayer", "nav.quicklayer"],
];

/** `page` for the page itself; `true` for the index of the area the page is in. */
function currentMark(page, target) {
  if (target === page) return ' aria-current="page"';
  return page.data.area && target.data.area === page.data.area ? ' aria-current="true"' : "";
}

// A page listed right under the page whose folder holds it is drawn as its child.
const isChild = (keys, i) => i > 0 && keys[i].startsWith(`${keys[i - 1]}/`);

function sideLinks(page, ctx, keys) {
  return keys.map((key, i) => {
    const target = ctx.byKey.get(key);
    const sub = isChild(keys, i) ? ' class="sub"' : "";
    return `<li${sub}><a href="${relUrl(page.outDir, target.outDir)}"${currentMark(page, target)}>${escapeHtml(labelOf(target))}</a></li>`;
  });
}

function areaOption(page, ctx, item) {
  const target = ctx.byKey.get(item.key);
  const current = target === page ? ' aria-current="page"' : "";
  return `<li><a id="cmp-${escapeHtml(item.key.split("/").at(-1))}" href="${relUrl(page.outDir, target.outDir)}" data-terms="${escapeHtml(item.terms)}"${current}>${escapeHtml(item.label)}</a></li>`;
}

/** The area's list, grouped as it says, with the field that filters it as you type. */
function areaList(page, ctx, area) {
  const t = ctx.strings;
  const groups = area.groups.map((group) => {
    const options = group.items.map((item) => areaOption(page, ctx, item));
    const id = `cmp-family-${escapeHtml(group.id)}`;
    const family = escapeHtml(`${group.id} ${group.title}`.toLowerCase());
    const title = `<p class="cmp-family" id="${id}">${escapeHtml(group.title)}</p>`;
    return `<div class="cmp-group" data-family="${family}">${title}<ul aria-labelledby="${id}">${options.join("")}</ul></div>`;
  });
  const filter = escapeHtml(t["components.filter"]);
  return [
    `<div class="side-group cmp-search"><p class="side-title" id="cmp-title">${escapeHtml(t["components.list"])}</p>`,
    `<input type="search" id="cmp-filter" class="cmp-filter" placeholder="${filter}" aria-label="${filter}" autocomplete="off" spellcheck="false" hidden>`,
    `<div id="cmp-list" class="cmp-list" aria-labelledby="cmp-title">${groups.join("")}</div>`,
    `<p class="cmp-none" role="status" hidden>${escapeHtml(t["components.none"])}</p></div>`,
  ].join("");
}

function sidebar(page, ctx, section) {
  const t = ctx.strings;
  const groups = ctx.nav[section].map(
    (group) =>
      `<div class="side-group"><p class="side-title">${escapeHtml(group.title)}</p><ul>${sideLinks(page, ctx, group.pages).join("")}</ul></div>`,
  );
  const area = ctx.areas[page.data.area];
  if (area) groups.push(areaList(page, ctx, area));
  return `<aside class="sidebar"><details class="side-menu" open><summary>${escapeHtml(t["nav.menu"])}</summary><nav aria-label="${escapeHtml(t["nav.menu"])}">${groups.join("")}</nav></details></aside>`;
}

function pager(page, ctx, section) {
  const t = ctx.strings;
  const order = navOrder(ctx.nav, section);
  const i = order.indexOf(page.key);
  if (i === -1) return "";
  const link = (key, cls, label) => {
    if (!key) return "<span></span>";
    const target = ctx.byKey.get(key);
    return `<a class="${cls}" href="${relUrl(page.outDir, target.outDir)}"><small>${escapeHtml(label)}</small><span>${escapeHtml(labelOf(target))}</span></a>`;
  };
  return `<nav class="pager" aria-label="${escapeHtml(t.prev)} / ${escapeHtml(t.next)}">${link(order[i - 1], "prev", t.prev)}${link(order[i + 1], "next", t.next)}</nav>`;
}

/** The spec and the catalog are built from other repositories, and belong with the developer guides. */
const hasGuides = (ctx) => !ctx.live || ctx.live.has(GUIDES);

function header(page, ctx) {
  const t = ctx.strings;
  const links = ctx.site.links;
  const home = ctx.byKey.get("index");
  const current = sectionOf(page, ctx.nav);
  const sections = TOP_SECTIONS.filter(([section]) => ctx.byKey.has(`${section}/index`)).map(
    ([section, label]) => {
      const target = ctx.byKey.get(`${section}/index`);
      const here = current === section ? ' aria-current="true"' : "";
      return `<a href="${relUrl(page.outDir, target.outDir)}"${here}>${escapeHtml(t[label])}</a>`;
    },
  );
  return `<a class="skip" href="#content">${escapeHtml(t.skip)}</a>
<header class="topbar"><div class="wrap topbar-inner">
<a class="brand" href="${relUrl(page.outDir, home.outDir)}"><img src="${relUrl(page.outDir, "assets/img/shelves-labs-96.png")}" alt="" width="30" height="30"><span>${escapeHtml(t.siteName)}</span></a>
<nav class="topnav" aria-label="${escapeHtml(t.siteName)}">
${sections.join("\n")}
${hasGuides(ctx) ? `<a href="${escapeHtml(links.spec)}">${escapeHtml(t["nav.spec"])}</a>\n<a href="${escapeHtml(links.catalog)}">${escapeHtml(t["nav.catalog"])}</a>\n` : ""}<a href="${escapeHtml(links.github)}">${escapeHtml(t["nav.github"])}</a>
</nav>
</div></header>`;
}

function footer(page, ctx) {
  const t = ctx.strings;
  const links = ctx.site.links;
  const at = (key) => relUrl(page.outDir, ctx.byKey.get(key).outDir);
  const guides = ctx.nav.footer.guides.map(
    (link) => `<a href="${at(link.page)}">${escapeHtml(t[link.label])}</a>`,
  );
  return `<footer><div class="wrap">
<div class="foot-grid">
<div class="foot-brand"><a class="foot-logo" href="${at("index")}"><img src="${relUrl(page.outDir, "assets/img/shelves-labs-96.png")}" alt="" width="34" height="34"><span>${escapeHtml(t.siteName)}</span></a><p>${escapeHtml(t["footer.blurb"])}</p></div>
<nav class="foot-col"><h4>${escapeHtml(t["footer.guides"])}</h4>${guides.join("")}</nav>
<nav class="foot-col"><h4>${escapeHtml(t["footer.project"])}</h4><a href="${escapeHtml(links.github)}">${escapeHtml(t["footer.org"])}</a>${hasGuides(ctx) ? `<a href="${escapeHtml(links.spec)}">${escapeHtml(t["nav.spec"])}</a><a href="${escapeHtml(links.catalog)}">${escapeHtml(t["nav.catalog"])}</a>` : ""}<a href="${escapeHtml(links.license)}">${escapeHtml(t["footer.license"])}</a></nav>
</div>
<hr class="foot-rule"><p class="foot-bottom">${escapeHtml(t["footer.copy"])}</p>
${ctx.analytics.notice}
</div></footer>`;
}

/** An area's own script, loaded only on its pages. */
function areaScript(page, ctx) {
  const area = ctx.areas[page.data.area];
  return area ? `<script type="module" src="${relUrl(page.outDir, area.script)}"></script>\n` : "";
}

function head(page, ctx) {
  const t = ctx.strings;
  const title = page.key === "index" ? `${t.siteName}` : `${page.title} · ${t.siteName}`;
  const desc = page.data.description || t.tagline;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="dark">
<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeHtml(desc)}">
<link rel="canonical" href="${escapeHtml(`${ctx.site.url}${page.outDir}`)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${escapeHtml(t.siteName)}">
<meta property="og:title" content="${escapeHtml(title)}">
<meta property="og:description" content="${escapeHtml(desc)}">
<link rel="icon" type="image/png" sizes="32x32" href="${relUrl(page.outDir, "assets/img/favicon-32.png")}">
<link rel="icon" type="image/png" sizes="16x16" href="${relUrl(page.outDir, "assets/img/favicon-16.png")}">
<link rel="icon" type="image/png" sizes="192x192" href="${relUrl(page.outDir, "assets/img/favicon-192.png")}">
<link rel="apple-touch-icon" href="${relUrl(page.outDir, "assets/img/apple-touch-icon.png")}">
<meta property="og:image" content="${escapeHtml(`${ctx.site.url}assets/img/shelves-labs.png`)}">
<link rel="stylesheet" href="${relUrl(page.outDir, "assets/style.css")}">
<script src="${relUrl(page.outDir, "assets/site.js")}" defer></script>
${areaScript(page, ctx)}${ctx.analytics.snippet}
</head>`;
}

/** A page in its chrome; `ctx.byKey` holds every page with its title. */
export function pageHtml(page, html, ctx) {
  const t = ctx.strings;
  const edit = `<p class="edit"><a href="${escapeHtml(`${ctx.site.edit}${page.rel}`)}">${escapeHtml(t.edit)}</a></p>`;
  const copyLabels = `data-copy-label="${escapeHtml(t.copy)}" data-copied-label="${escapeHtml(t.copied)}"`;
  const section = sectionOf(page, ctx.nav);
  if (!section) {
    return `${head(page, ctx)}
<body class="page-${escapeHtml(page.data.layout || "plain")}" ${copyLabels}>
${header(page, ctx)}
<main id="content" class="wrap home">
${html}
</main>
${footer(page, ctx)}
</body>
</html>
`;
  }
  const banner = t[`banner.${section}`] ?? t.banner;
  return `${head(page, ctx)}
<body class="page-docs" ${copyLabels}>
${header(page, ctx)}
<div class="banner" role="status"><div class="wrap">${escapeHtml(banner)}</div></div>
<div class="wrap docs">
${sidebar(page, ctx, section)}
<main id="content" class="doc">
<article>
${html}
</article>
${pager(page, ctx, section)}
${edit}
</main>
</div>
${footer(page, ctx)}
</body>
</html>
`;
}

/** The not-found page, with root-relative addresses so that it works at any address. */
export function notFoundPage(ctx) {
  const t = ctx.strings;
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="dark"><title>404 · ${escapeHtml(t.siteName)}</title>
<link rel="icon" type="image/png" sizes="32x32" href="/assets/img/favicon-32.png"><link rel="stylesheet" href="/assets/style.css">
${ctx.analytics.snippet}
</head><body class="page-plain"><main id="content" class="wrap home notfound">
<section><h1>${escapeHtml(t["notFound.title"])}</h1><p>${escapeHtml(t["notFound.body"])}</p><p class="cta"><a class="btn primary" href="/">${escapeHtml(t["nav.home"])}</a><a class="btn" href="/${hasGuides(ctx) ? "developers" : "packages"}/">${escapeHtml(t[hasGuides(ctx) ? "nav.developers" : "nav.packages"])}</a></p></section>
</main></body></html>
`;
}
