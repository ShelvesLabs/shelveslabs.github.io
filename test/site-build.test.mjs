import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { assemble, siteTokens } from "../scripts/site.mjs";
import { parseFrontmatter, routeOf } from "../scripts/content.mjs";
import { checkLinks, linkResolver, relUrl } from "../scripts/links.mjs";
import { renderMarkdown, slugify, standardDirectives } from "../scripts/markdown.mjs";
import { robots, sitemap } from "../scripts/sitemap.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const BUILD = join(ROOT, "scripts/build.mjs");
const CHECK = join(ROOT, "scripts/check-links.mjs");
const PREVIEW = join(ROOT, "scripts/preview.mjs");
const strings = JSON.parse(readFileSync(join(ROOT, "content/strings.json"), "utf8"));
const site = JSON.parse(readFileSync(join(ROOT, "content/site.json"), "utf8"));

const md = (src, opts) => renderMarkdown(src, opts).html;

const NAV = {
  developers: [{ title: "Overview", pages: ["developers/index", "developers/concepts"] }],
  footer: { guides: [{ page: "developers/index", label: "footer.newPlugin" }] },
};
const PAGES = [
  { rel: "index.md", text: "---\nlayout: home\n---\n# Home\n\nWelcome.\n" },
  {
    rel: "developers/index.md",
    text: "---\nnav: Developers\ndescription: Build plugins.\n---\n# Build plugins\n\nSee [Concepts](concepts.md#terms).\n\n```sh\nnpm run build\n```\n",
  },
  { rel: "developers/concepts.md", text: "# Concepts\n\n## Terms\n\nText.\n" },
];
const ASSETS = [
  { path: "assets/style.css", data: Buffer.from("body{}") },
  { path: "assets/img/x.png", data: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x00, 0xff]) },
];

const input = (overrides = {}) => ({
  nav: NAV,
  strings,
  site,
  pages: PAGES,
  assets: ASSETS,
  analytics: null,
  ...overrides,
});
const assembled = (overrides) => new Map(assemble(input(overrides)).files);
const text = (files, path) => String(files.get(path));

/** An in-memory tree for the checker: path to text. */
function treeOf(files) {
  const paths = Object.keys(files);
  return {
    pages: () => paths.filter((p) => p.endsWith(".html")).sort(),
    read: (p) => files[p],
    exists: (p) => p === "" || p in files || paths.some((f) => f.startsWith(`${p}/`)),
    isDirectory: (p) => p === "" || (!(p in files) && paths.some((f) => f.startsWith(`${p}/`))),
  };
}

describe("Site build", () => {
  it("splits the front matter from the body", () => {
    const { data, body } = parseFrontmatter('---\nnav: Quick\ndescription: "A b"\n---\n# T\n');
    assert.deepEqual(data, { nav: "Quick", description: "A b" });
    assert.equal(body, "# T\n");
    assert.deepEqual(parseFrontmatter("# T\n"), { data: {}, body: "# T\n" });
  });

  it("derives the route from the page path", () => {
    assert.equal(routeOf("index.md"), "");
    assert.equal(routeOf("developers/index.md"), "developers/");
    assert.equal(routeOf("developers/concepts.md"), "developers/concepts/");
  });

  it("computes relative addresses between routes and to assets", () => {
    assert.equal(relUrl("developers/concepts/", "developers/"), "../");
    assert.equal(relUrl("", "developers/"), "developers/");
    assert.equal(relUrl("developers/", "developers/"), "./");
    assert.equal(relUrl("developers/new-plugin/", "assets/style.css"), "../../assets/style.css");
    assert.equal(relUrl("developers/new-plugin/", "developers/publish/"), "../publish/");
    assert.equal(relUrl("", "assets/img/x.png"), "assets/img/x.png");
  });

  it("fails the assembly on a page without a level-1 heading, naming it", () => {
    const pages = [PAGES[0], { rel: "developers/index.md", text: "Just text.\n" }, PAGES[2]];
    assert.throws(() => assemble(input({ pages })), /developers\/index\.md: missing a # title/);
  });

  it("fails the assembly when the navigation and the pages disagree", () => {
    const listsMissing = {
      ...NAV,
      developers: [{ title: "O", pages: ["developers/index", "developers/nope"] }],
    };
    assert.throws(() => assemble(input({ nav: listsMissing })), /nav\.json lists developers\/nope/);
    const extra = [...PAGES, { rel: "developers/extra.md", text: "# Extra\n" }];
    assert.throws(() => assemble(input({ pages: extra })), /developers\/extra\.md is not listed/);
    const badLabel = {
      ...NAV,
      footer: { guides: [{ page: "developers/index", label: "footer.nope" }] },
    };
    assert.throws(() => assemble(input({ nav: badLabel })), /footer label footer\.nope/);
  });

  it("slugs headings like the code host", () => {
    assert.equal(slugify("Contract version and `apiRange`"), "contract-version-and-apirange");
    assert.equal(slugify("Ação é código"), "acao-e-codigo");
    assert.equal(slugify("Moving: &quot;Run…&quot;"), "moving-run");
  });

  it("gives headings ids and anchor links, explicit ids first", () => {
    const r = renderMarkdown(
      "# Title\n\n## Setup\n\n## Setup\n\n## Configuration {#setup-custom}\n",
    );
    assert.deepEqual(
      r.headings.map((h) => h.id),
      ["title", "setup", "setup-1", "setup-custom"],
    );
    assert.match(r.html, /<h2 id="setup">Setup<a class="anchor" href="#setup"/);
    assert.match(r.html, /<h1 id="title">Title<\/h1>/);
  });

  it("escapes raw HTML and every special character", () => {
    assert.equal(md("<script>x</script> & y"), "<p>&lt;script&gt;x&lt;/script&gt; &amp; y</p>");
  });

  it("renders inline code, emphasis and links", () => {
    assert.equal(
      md("**a** *b* `<c>` [d](https://e.org)"),
      '<p><strong>a</strong> <em>b</em> <code>&lt;c&gt;</code> <a href="https://e.org" rel="noopener">d</a></p>',
    );
    assert.equal(md("snake_case_name stays"), "<p>snake_case_name stays</p>");
  });

  it("gives fenced code a copy button and keeps it verbatim", () => {
    const r = renderMarkdown("```sh\nnpx a <b> && c\n```\n", { labels: { copy: "Copy it" } });
    assert.equal(r.codeBlocks, 1);
    assert.match(r.html, /<button type="button" class="copy" data-copy>Copy it<\/button>/);
    assert.match(r.html, /<code class="language-sh">npx a &lt;b&gt; &amp;&amp; c<\/code>/);
  });

  it("marks added and removed lines of a diff block", () => {
    const html = md("```diff\n- old\n+ new\n  same\n```\n");
    assert.match(
      html,
      /<span class="d-del">- old<\/span>\n<span class="d-add">\+ new<\/span>\n  same/,
    );
  });

  it("nests lists and keeps code blocks inside items", () => {
    const html = md("1. Run:\n\n   ```sh\n   pnpm i\n   ```\n2. Then\n   - a\n   - b\n");
    assert.match(html, /^<ol><li><p>Run:<\/p>\n<div class="code">/);
    assert.match(html, /<li><p>Then<\/p>\n<ul><li>a<\/li><li>b<\/li><\/ul><\/li><\/ol>$/);
  });

  it("renders tight lists and task items", () => {
    assert.equal(md("- a\n- b\n"), "<ul><li>a</li><li>b</li></ul>");
    assert.equal(
      md("- [ ] todo\n- [x] done\n"),
      '<ul><li class="task"><input type="checkbox" disabled> todo</li><li class="task"><input type="checkbox" disabled checked> done</li></ul>',
    );
  });

  it("splits table cells, keeping escaped pipes and pipes in code", () => {
    const html = md("| a | b |\n|---|:-:|\n| `x|y` | z \\| w |\n");
    assert.match(html, /<td><code>x\|y<\/code><\/td><td style="text-align:center">z \| w<\/td>/);
  });

  it("renders callouts with their label and plain quotes as blockquotes", () => {
    assert.equal(
      md("> [!WARNING]\n> Careful.\n", { labels: { WARNING: "Watch out" } }),
      '<div class="callout callout-warning" role="note"><p class="callout-title">Watch out</p><p>Careful.</p></div>',
    );
    assert.equal(md("> Plain.\n"), "<blockquote><p>Plain.</p></blockquote>");
  });

  it("renders the site directives: a hero holding buttons, and cards", () => {
    const html = md(
      "::: hero\n# T\n\n::: buttons\n- [A](a.md)\n- [B](https://b)\n:::\n:::\n\n::: cards\n- [C](c.md): text\n- **D**: more\n:::\n",
      { directives: standardDirectives },
    );
    assert.match(
      html,
      /<div class="blk-hero"><h1 id="t">T<\/h1>\n<div class="cta"><a class="btn primary" href="a.md">A<\/a><a class="btn" href="https:\/\/b">B<\/a><\/div><\/div>/,
    );
    assert.match(
      html,
      /<a class="card card-link" href="c.md"><h3>C<\/h3><p>text<\/p><\/a><div class="card"><h3>D<\/h3><p>more<\/p><\/div>/,
    );
  });

  it("renders directives through the registry and fails on bad blocks", () => {
    const shout = (lines, r) => `<b>${r.inline(lines.join(" "))}</b>`;
    assert.equal(md("::: shout\nhi *x*\n:::\n", { directives: { shout } }), "<b>hi <em>x</em></b>");
    assert.equal(md("::: foo\ntext\n:::\n"), '<div class="blk-foo"><p>text</p></div>');
    assert.throws(() => md("::: foo\ntext\n"), /unclosed ::: foo block/);
    assert.throws(
      () => md("::: cards\n- plain words\n:::\n", { directives: standardDirectives }),
      /card item must start with a link or \*\*title\*\*/,
    );
  });

  it("renders inline tokens and fails on an unknown kind", () => {
    const html = md("[[badge:verified]]", { inlineTokens: { badge: (v) => `<b>${v}</b>` } });
    assert.equal(html, "<p><b>verified</b></p>");
    assert.throws(() => md("[[nope:x]]"), /unknown inline token \[\[nope:x\]\]/);
  });

  it("registers the badges and statuses and refuses other values", () => {
    const tokens = siteTokens(strings);
    for (const v of ["verified", "community", "unverified"]) {
      assert.equal(tokens.badge(v), `<span class="badge badge-${v}">${v}</span>`);
    }
    for (const v of ["available", "draft", "planned"]) {
      assert.equal(
        tokens.status(v),
        `<span class="status status-${v}">${strings[`status.${v}`]}</span>`,
      );
    }
    assert.throws(() => tokens.badge("gold"), /unknown badge gold/);
    assert.throws(() => tokens.status("soon"), /unknown status soon/);
  });

  it("resolves page links from the source path", () => {
    const page = { rel: "developers/new-plugin/index.md", outDir: "developers/new-plugin/" };
    const byKey = new Map([["developers/publish", { outDir: "developers/publish/" }]]);
    const resolveLink = linkResolver(page, byKey);
    assert.equal(
      md("[p](../publish.md#sign)", { resolveLink }),
      '<p><a href="../publish/#sign">p</a></p>',
    );
    assert.throws(
      () => md("[x](../nope.md)", { resolveLink }),
      /developers\/new-plugin\/index\.md: link to a missing page: \.\.\/nope\.md/,
    );
    assert.throws(
      () => md("[x](../file.txt)", { resolveLink }),
      /must point at a \.md page: \.\.\/file\.txt/,
    );
    assert.equal(
      md("![i](/assets/x.png)", { resolveLink }),
      '<p><img src="../../assets/x.png" alt="i"></p>',
    );
    assert.equal(
      md("[e](https://e.org/) [f](#frag)", { resolveLink }),
      '<p><a href="https://e.org/" rel="noopener">e</a> <a href="#frag">f</a></p>',
    );
  });

  it("wraps a guide page in the documentation chrome", () => {
    const html = text(assembled(), "developers/index.html");
    assert.match(html, /<title>Build plugins · Shelves Labs<\/title>/);
    assert.match(html, /<meta name="description" content="Build plugins\.">/);
    assert.match(
      html,
      /<link rel="canonical" href="https:\/\/shelveslabs\.github\.io\/developers\/">/,
    );
    assert.match(html, /<div class="banner" role="status">/);
    assert.match(html, /<li><a href="\.\/" aria-current="page">Developers<\/a><\/li>/);
    assert.match(
      html,
      /<nav class="pager"[^>]*><span><\/span><a class="next" href="concepts\/"><small>Next<\/small><span>Concepts<\/span><\/a><\/nav>/,
    );
    assert.match(html, new RegExp(`href="${site.edit}developers/index\\.md"`));
    assert.match(html, /<link rel="stylesheet" href="\.\.\/assets\/style\.css">/);
    assert.match(html, /<a href="concepts\/#terms">Concepts<\/a>/);
  });

  it("wraps the home page in the plain chrome", () => {
    const html = text(assembled(), "index.html");
    assert.match(html, /<title>Shelves Labs<\/title>/);
    assert.match(html, new RegExp(`<meta name="description" content="${strings.tagline}">`));
    assert.match(html, /<body class="page-home"/);
    assert.doesNotMatch(html, /class="banner"|class="sidebar"|class="pager"/);
    assert.match(html, /<link rel="stylesheet" href="assets\/style\.css">/);
  });

  it("writes the not-found page with root-relative addresses", () => {
    const html = text(assembled(), "404.html");
    assert.match(
      html,
      new RegExp(`<h1>${strings["notFound.title"]}</h1><p>${strings["notFound.body"]}</p>`),
    );
    assert.match(
      html,
      /<a class="btn primary" href="\/">Home<\/a><a class="btn" href="\/developers\/">Developers<\/a>/,
    );
    assert.match(html, /<link rel="stylesheet" href="\/assets\/style\.css">/);
  });

  it("puts the copy labels on the body and the client script in the head", () => {
    const html = text(assembled(), "developers/index.html");
    assert.match(
      html,
      /<body class="page-docs" data-copy-label="Copy" data-copied-label="Copied">/,
    );
    assert.match(html, /<script src="\.\.\/assets\/site\.js" defer><\/script>/);
    assert.match(html, /<button type="button" class="copy" data-copy>Copy<\/button>/);
  });

  it("assembles every page, asset and generated file", () => {
    const result = assemble(input());
    assert.deepEqual(
      { pages: result.pages, counting: result.counting },
      { pages: 3, counting: "off" },
    );
    const files = new Map(result.files);
    assert.deepEqual([...files.keys()].sort(), [
      ".nojekyll",
      "404.html",
      "assets/img/x.png",
      "assets/style.css",
      "developers/concepts/index.html",
      "developers/index.html",
      "index.html",
      "robots.txt",
      "sitemap.xml",
    ]);
    assert.equal(Buffer.compare(files.get("assets/img/x.png"), ASSETS[1].data), 0);
  });

  it("gives the same bytes when assembled twice", () => {
    const a = assembled();
    const b = assembled();
    assert.deepEqual([...a.keys()], [...b.keys()]);
    for (const [path, data] of a)
      assert.equal(Buffer.compare(Buffer.from(data), Buffer.from(b.get(path))), 0);
  });

  it("leaves out the sections that nav.published does not list", () => {
    const nav = {
      ...NAV,
      published: [],
      footer: { guides: [{ page: "index", label: "footer.newPlugin" }] },
    };
    const files = assembled({ nav });
    assert.equal(files.has("developers/index.html"), false);
    assert.doesNotMatch(text(files, "index.html"), /developers/);
  });

  it("gives a second section its own sidebar, order and banner", () => {
    const nav = {
      ...NAV,
      quicklayer: [{ title: "QuickLayer", pages: ["quicklayer/index", "quicklayer/ranking"] }],
    };
    const pages = [
      ...PAGES,
      { rel: "quicklayer/index.md", text: "# QuickLayer\n" },
      { rel: "quicklayer/ranking.md", text: "# Ranking\n" },
    ];
    const s = { ...strings, "banner.quicklayer": "Preview of QuickLayer." };
    const html = text(assembled({ nav, pages, strings: s }), "quicklayer/ranking/index.html");
    assert.match(
      html,
      /<div class="banner" role="status"><div class="wrap">Preview of QuickLayer\.<\/div>/,
    );
    assert.match(
      html,
      /<aside class="sidebar">.*<p class="side-title">QuickLayer<\/p><ul><li><a href="\.\.\/">QuickLayer<\/a><\/li><li><a href="\.\/" aria-current="page">Ranking<\/a><\/li><\/ul>/,
    );
    assert.doesNotMatch(html, /side-title">Overview</);
    assert.match(
      html,
      /<a class="prev" href="\.\.\/"><small>Previous<\/small><span>QuickLayer<\/span><\/a><span><\/span><\/nav>/,
    );
    assert.doesNotMatch(html, /aria-current="true">Developers/);
    const extra = [...pages, { rel: "quicklayer/extra.md", text: "# Extra\n" }];
    assert.throws(
      () => assemble(input({ nav, pages: extra, strings: s })),
      /quicklayer\/extra\.md is not listed/,
    );
  });

  it("writes the sitemap and the robots file", () => {
    const pages = [{ outDir: "" }, { outDir: "developers/" }];
    assert.equal(
      sitemap(pages, "https://x.test/"),
      '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n<url><loc>https://x.test/</loc></url>\n<url><loc>https://x.test/developers/</loc></url>\n</urlset>\n',
    );
    assert.equal(
      robots("https://x.test/"),
      "User-agent: *\nAllow: /\nSitemap: https://x.test/sitemap.xml\n",
    );
    assert.match(
      text(assembled(), "sitemap.xml"),
      /<loc>https:\/\/shelveslabs\.github\.io\/developers\/concepts\/<\/loc>/,
    );
  });

  it("reports broken links and missing anchors of the tree", () => {
    const tree = treeOf({
      "index.html":
        '<a href="developers/">d</a><a href="assets/style.css">s</a><a href="missing/">m</a><a href="developers/#nope">n</a><pre><code><a href="no">x</a></code></pre><a href="https://e.org/">e</a><a href="">empty</a>',
      "developers/index.html":
        '<h1 id="top">D</h1><a href="../">up</a><img src="/assets/style.css"><a href="#top">t</a>',
      "assets/style.css": "",
      "404.html": '<a href="/nowhere/">x</a>',
    });
    const result = checkLinks(tree);
    assert.deepEqual(result.problems, [
      "index.html: broken link missing/",
      "index.html: missing anchor developers/#nope",
    ]);
    assert.equal(result.files, 3);
    assert.equal(result.links, 7);
  });

  it("escapes the front matter layout inside the body's class", () => {
    const pages = [{ rel: "index.md", text: '---\nlayout: x" onload="a<b>&c\n---\n# Home\n' }];
    const html = text(assembled({ pages: [...pages, PAGES[1], PAGES[2]] }), "index.html");
    assert.match(
      html,
      /<body class="page-x&quot; onload=&quot;a&lt;b&gt;&amp;c" data-copy-label="Copy" data-copied-label="Copied">/,
    );
  });

  it("escapes a title with an ampersand, a quote and angle brackets once", () => {
    const pages = [
      PAGES[0],
      { rel: "developers/index.md", text: '# A & B "q" `<x>`\n' },
      { rel: "developers/concepts.md", text: "# C & D\n" },
    ];
    const html = text(assembled({ pages }), "developers/index.html");
    assert.match(html, /<title>A &amp; B &quot;q&quot; &lt;x&gt; · Shelves Labs<\/title>/);
    assert.match(html, /aria-current="page">A &amp; B &quot;q&quot; &lt;x&gt;<\/a>/);
    assert.match(html, /<small>Next<\/small><span>C &amp; D<\/span>/);
    assert.doesNotMatch(html, /&amp;amp;|&amp;quot;|&amp;lt;/);
  });

  it("escapes the site addresses once wherever the chrome writes them", () => {
    const odd = 'https://x.test/?a=1&b="2"/';
    const addresses = {
      url: odd,
      edit: odd,
      links: { spec: odd, catalog: odd, github: odd, license: odd },
    };
    const html = text(assembled({ site: addresses }), "developers/index.html");
    const once = "https://x.test/?a=1&amp;b=&quot;2&quot;/";
    assert.ok(html.includes(`<link rel="canonical" href="${once}developers/">`));
    assert.ok(
      html.includes(`<meta property="og:image" content="${once}assets/img/shelves-labs.png">`),
    );
    assert.ok(html.includes(`<p class="edit"><a href="${once}developers/index.md">`));
    assert.equal(html.split(`<a href="${once}">`).length - 1, 7);
    assert.doesNotMatch(html, /&amp;amp;|b="2"/);
  });

  it("turns two trailing spaces into a line break", () => {
    assert.equal(md("one  \ntwo\nthree  \n"), "<p>one<br>\ntwo\nthree</p>");
  });

  it("fails the assembly on a page with two level-1 headings, naming it", () => {
    const pages = [PAGES[0], { rel: "developers/index.md", text: "# One\n\n# Two\n" }, PAGES[2]];
    assert.throws(() => assemble(input({ pages })), /developers\/index\.md: more than one # title/);
  });

  it("names the page once when a link points at a missing page", () => {
    const pages = [
      PAGES[0],
      { rel: "developers/index.md", text: "# D\n\n[x](nope.md)\n" },
      PAGES[2],
    ];
    assert.throws(
      () => assemble(input({ pages })),
      (err) => err.message === "developers/index.md: link to a missing page: nope.md",
    );
  });

  it("reports malformed escapes and checks on", () => {
    const tree = treeOf({
      "a.html": '<h1 id="t">A</h1><a href="b%zz.html">x</a><a href="a.html#%zz">y</a>',
      "b.html": '<a href="nowhere.html">z</a>',
    });
    const result = checkLinks(tree);
    assert.deepEqual(result.problems, [
      "a.html: broken link b%zz.html",
      "a.html: missing anchor a.html#%zz",
      "b.html: broken link nowhere.html",
    ]);
    assert.equal(result.files, 2);
    assert.equal(result.links, 3);
  });

  describe("the commands", () => {
    const outDir = join(mkdtempSync(join(tmpdir(), "site-")), "tree");
    let built;

    before(() => {
      built = spawnSync(process.execPath, [BUILD, ROOT, outDir], { encoding: "utf8" });
    });

    it("builds the repository and reports pages and counting", () => {
      assert.equal(built.status, 0, built.stderr);
      assert.match(
        built.stdout,
        /^\[build-site\] \d+ pages -> .+ · analytics (on \([a-z0-9-]+\)|off)\n$/,
      );
      assert.ok(existsSync(join(outDir, "index.html")));
      assert.ok(existsSync(join(outDir, ".nojekyll")));
      assert.ok(existsSync(join(outDir, "assets/style.css")));
    });

    it("fails and names the page when a guide has no title", () => {
      const repo = mkdtempSync(join(tmpdir(), "site-bad-"));
      mkdirSync(join(repo, "content/en/developers"), { recursive: true });
      writeFileSync(
        join(repo, "content/nav.json"),
        JSON.stringify({
          developers: [{ title: "O", pages: ["developers/index"] }],
          footer: { guides: [] },
        }),
      );
      writeFileSync(join(repo, "content/strings.json"), JSON.stringify(strings));
      writeFileSync(join(repo, "content/site.json"), JSON.stringify(site));
      writeFileSync(join(repo, "content/en/index.md"), "# Home\n");
      writeFileSync(join(repo, "content/en/developers/index.md"), "Just text.\n");
      const run = spawnSync(process.execPath, [BUILD, repo, join(repo, "out")], {
        encoding: "utf8",
      });
      assert.equal(run.status, 1);
      assert.match(run.stderr, /\[build-site\] developers\/index\.md: missing a # title/);
    });

    it("checks the tree, and asks for a build when it is missing", () => {
      const ok = spawnSync(process.execPath, [CHECK, outDir], { encoding: "utf8" });
      assert.equal(ok.status, 0, ok.stderr);
      assert.match(ok.stdout, /^\[check-links\] \d+ pages, \d+ internal links, 0 problem\(s\)\n$/);
      const missing = spawnSync(process.execPath, [CHECK, join(outDir, "nope")], {
        encoding: "utf8",
      });
      assert.equal(missing.status, 2);
      assert.match(missing.stderr, /run `pnpm build` first/);
    });

    it("fails and names the file when a data file is not valid JSON", () => {
      const repo = mkdtempSync(join(tmpdir(), "site-json-"));
      mkdirSync(join(repo, "content/en"), { recursive: true });
      writeFileSync(join(repo, "content/nav.json"), "{ not json");
      const run = spawnSync(process.execPath, [BUILD, repo, join(repo, "out")], {
        encoding: "utf8",
      });
      assert.equal(run.status, 1);
      assert.match(run.stderr, /^\[build-site\] content\/nav\.json: /);
    });

    describe("the preview", () => {
      let child;
      let address;

      before(async () => {
        child = spawn(process.execPath, [PREVIEW, outDir], { env: { ...process.env, PORT: "0" } });
        address = await new Promise((resolve, reject) => {
          let out = "";
          child.stdout.on("data", (chunk) => {
            out += chunk;
            const m = /\[preview\] (http:\/\/localhost:\d+\/)/.exec(out);
            if (m) resolve(m[1]);
          });
          child.on("exit", (code) => reject(new Error(`preview exited with ${code}`)));
        });
      });

      after(() => child.kill());

      it("previews the tree: a route, the not-found page and a content type", async () => {
        const page = await fetch(`${address}packages/`);
        assert.equal(page.status, 200);
        assert.match(await page.text(), /<title>.+ · Shelves Labs<\/title>/);
        const missing = await fetch(`${address}nope/`);
        assert.equal(missing.status, 404);
        assert.match(await missing.text(), new RegExp(strings["notFound.title"]));
        const css = await fetch(`${address}assets/style.css`);
        assert.equal(css.status, 200);
        assert.equal(css.headers.get("content-type"), "text/css");
      });

      it("types images, handles malformed addresses and never caches", async () => {
        const png = await fetch(`${address}assets/img/favicon-32.png`);
        assert.equal(png.status, 200);
        assert.equal(png.headers.get("content-type"), "image/png");
        assert.equal(png.headers.get("cache-control"), "no-store");
        await png.arrayBuffer();
        const page = await fetch(`${address}developers/`);
        assert.equal(page.headers.get("cache-control"), "no-store");
        await page.text();
        for (const path of ["nope/", "%zz/"]) {
          const res = await fetch(`${address}${path}`);
          assert.equal(res.status, 404, path);
          assert.equal(res.headers.get("content-type"), "text/html; charset=utf-8", path);
          assert.equal(res.headers.get("cache-control"), "no-store", path);
          assert.match(await res.text(), new RegExp(strings["notFound.title"]), path);
        }
      });
    });

    describe("the preview without a whole tree", () => {
      it("refuses a folder with no built site, asking for a build", () => {
        const empty = mkdtempSync(join(tmpdir(), "preview-empty-"));
        for (const tree of [join(empty, "missing"), empty]) {
          const run = spawnSync(process.execPath, [PREVIEW, tree], {
            encoding: "utf8",
            env: { ...process.env, PORT: "0" },
            timeout: 10_000,
          });
          assert.equal(run.status, 2, tree);
          assert.match(run.stderr, /run `pnpm run build` first/, tree);
          assert.doesNotMatch(run.stdout, /\[preview\] http/, tree);
        }
      });

      it("answers in plain text without a not-found page and keeps serving", async () => {
        const tree = mkdtempSync(join(tmpdir(), "preview-bare-"));
        writeFileSync(join(tree, "index.html"), "<!doctype html><title>bare</title>");
        const child = spawn(process.execPath, [PREVIEW, tree], {
          env: { ...process.env, PORT: "0" },
        });
        try {
          const address = await new Promise((resolve, reject) => {
            let out = "";
            child.stdout.on("data", (chunk) => {
              out += chunk;
              const m = /\[preview\] (http:\/\/localhost:\d+\/)/.exec(out);
              if (m) resolve(m[1]);
            });
            child.on("exit", (code) => reject(new Error(`preview exited with ${code}`)));
          });
          const missing = await fetch(`${address}nope/`);
          assert.equal(missing.status, 404);
          assert.equal(missing.headers.get("content-type"), "text/plain; charset=utf-8");
          assert.equal(missing.headers.get("cache-control"), "no-store");
          assert.equal(await missing.text(), "Not found\n");
          const root = await fetch(address);
          assert.equal(root.status, 200);
          assert.match(await root.text(), /<title>bare<\/title>/);
        } finally {
          child.kill();
        }
      });
    });
  });
});
