# shelveslabs.github.io

The Shelves Labs website (<https://shelveslabs.github.io/>): the family's home page, the developer guides for writing ShelvesHub plugins and the QuickLayer pages. The spec (`/shps/`) and the factory catalog (`/catalog/`) are built from their own repositories; this site links to them.

## Development

Node.js 26 and pnpm 12. The pages build with the Node.js standard library; the Components area under the UI library (`/packages/ui/components/`) also needs `@shelveslabs/ui`: the published package, and its gallery from the `ui` repository cloned into `.ui-gallery` at the tag of that version.

```sh
pnpm install
git clone --depth 1 --branch "v$(node -p 'require("./package.json").devDependencies["@shelveslabs/ui"]')" \
  https://github.com/shelveslabs/ui.git .ui-gallery
pnpm check      # lint and format, build, link and anchor check, tests
pnpm preview    # build, then serve _site/ at http://localhost:4173/ (PORT overrides the port)
```

## Writing pages

Pages are Markdown files under `content/en/`, with a small front matter block:

```markdown
---
nav: Short sidebar label
description: One sentence for search engines and link previews.
---

# Page title

## A section {#a-section}

See [Publish](../publish.md#sign-it).
```

- Every page has exactly one `#` heading, its title; a `title` in the front matter overrides the text in the tab and the navigation.
- Link to other pages by their Markdown path; the build turns it into the right URL and fails on a missing page. The link check finds missing anchors after the build. Images use root paths (`/assets/img/...`).
- Supported: headings (`{#id}` sets the id), paragraphs (two trailing spaces force a line break), nested lists and checklists, fenced code (`diff` blocks are colored), pipe tables, links, callouts (`> [!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]`, `[!CAUTION]`), the blocks `::: cards`, `::: buttons`, `::: hero` and `::: samples` (a component's samples frame), and the inline tokens `[[badge:verified]]` and `[[status:draft]]`.
- Raw HTML is not supported: everything is escaped, front matter values included.
- A page under a section's folder (`developers/`, `quicklayer/`) must be listed in `content/nav.json`, which sets the sidebar order. A new section is a new key there, with its pages under a folder of that name. A new directive is registered in `scripts/directives.mjs`.
- Interface strings live in `content/strings.json`, the site addresses in `content/site.json`, and the optional page-view counting in `analytics.json` (an empty `code` turns it off).

## Components area

The build writes one page per entry of the library's gallery (`gallery/` in the `ui` repository, not published with the package): its summary, the samples of each state, a props table read from the package's published declarations (`dist/*.d.ts`) with the TypeScript compiler, the uses to copy and the pieces used with it. Nothing on those pages is written by hand. The samples draw in a frame of their own (`assets/components/stage.html`) with React and the library, so the page's styles and the library's stay apart. A choice above them draws the states at another density or look, with the values the library's types allow, and keeps it in the page's address; without scripts, the page still shows the props and the uses. `scripts/components/source.mjs` says where the library comes from.

## Published sections

`published` in `content/nav.json` lists the sections the build includes; a section left out stays in `content/en/` but is not built, and the pages that remain must not link to it. To bring `developers` back, add it to that list, put its link back in the `footer` of `nav.json`, and restore the home page from `content-held/home-with-developers.md`. The Spec and Catalog links of the top bar and footer show with it. Without a `published` list every section is built.

## Publishing

Every pull request merged into `main` is published to GitHub Pages. Pull request titles follow Conventional Commits.

## License

Site code and content: [MIT](LICENSE). The Shelves Labs logo (`assets/img/shelves-labs*.png`, `favicon-*.png`, `apple-touch-icon.png`) is the project's own mark, the organization avatar, and is not covered by that license grant. For the linked projects, each repository's LICENSE file is authoritative: the code is MIT, the plugin template MIT-0 and the SHPS spec text CC-BY-4.0.
