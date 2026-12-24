# shelveslabs.github.io

The Shelves Labs website (<https://shelveslabs.github.io/>): the family's home page, the packages, the developer guides for writing ShelvesHub plugins and the QuickLayer pages. Served by GitHub Pages. The spec (`/shps/`) and the factory catalog (`/catalog/`) are built from their own repositories; this site links to them.

## Development

Node.js 26 and pnpm 12. The Components area under the UI library (`/packages/ui/components/`) needs the library's gallery, which is not published with the package: clone the `ui` repository into `.ui-gallery` at the tag of the installed version.

```sh
pnpm install
git clone --depth 1 --branch "v$(node -p 'require("./package.json").dependencies["@shelveslabs/ui"]')" \
  https://github.com/shelveslabs/ui.git .ui-gallery
pnpm dev       # local server
pnpm build     # the site, in dist/
pnpm preview   # serves the build
pnpm check     # format, types, lint, tests, then the build: links and anchors, page checks
```

CI uses `check`, and Pages repeats it before publishing.

## Writing pages

Pages are Markdown or MDX files under `src/content/pages/`; the file's path is its address (`packages/ui.md` is `/packages/ui/`, an `index` file is its folder). A small front matter block comes first:

```markdown
---
nav: Short sidebar label
description: One sentence for search engines and link previews.
---

# Page title

## A section {#a-section}

See [Publish](/developers/publish/#sign-it).
```

- Every page has exactly one `#` heading, its title; a `title` in the front matter overrides the text in the tab and the navigation.
- `{#id}` sets a heading's id in `.md` pages. Link to other pages by their address; the link check finds missing pages and anchors after the build. Images live in `src/assets/`, linked by a relative path, and the build makes the sizes and the lighter format each screen gets.
- Pages that need more than Markdown are `.mdx` and use the site's components without importing them: `<Hero>`, `<Buttons>` with `<Button href primary>`, `<Cards>` with `<Card title href>`, `<Callout type="note">` (also `tip`, `important`, `warning`, `caution`), `<Badge kind="verified" />` and `<Status value="draft" />`, `<Version of="@shelveslabs/ui" />`. They live in `src/components/content/`.
- A page under a section's folder must be listed in `src/nav.ts`, which sets the sidebar order; the build fails when the two disagree. A new section is a new entry there, with its pages under a folder of that name, or under the subfolder its `folder` names, as the UI library's section owns `packages/ui/`.
- The Deck Shelves and QuickLayer releases the pages name come from `src/releases.json`, which Renovate keeps on each repository's GitHub releases; a page never writes a version by hand, and a test fails when one does. The packages' versions work the same way: the ones the site installs come from `package.json` and the others are in `src/versions.json`, and a page shows one with `<Version of="@shelveslabs/ui" />`. The daily `Published versions` workflow fails when a package or a plugin has a release the site does not show yet.
- Interface strings and the site addresses live in `src/site.ts`, and the optional page-view counting in `analytics.json` (an empty `code` turns it off).

## Components area

The build writes one page per entry of the library's gallery: its summary, the samples of each state, a props table read from the package's published declarations with the TypeScript compiler, the uses to copy and the pieces used with it. Nothing on those pages is written by hand; the code is in `src/gallery/`. The samples draw in a frame of their own (`/packages/ui/samples/`) with React and the library, so the page's styles and the library's stay apart. A choice above them draws the states at another density or look, with the values the library's types allow, and keeps it in the page's address; without scripts, the page still shows the props and the uses. The UX catalog (`/packages/ui/catalog/`) lists the same entries by surface, by whether the client's piece or the library's own is drawn, and by package entry, from `src/gallery/catalog.ts`.

## Package reference

The reference of `@deck-shelves/api` and of `@shelveslabs/data` is written by the build from the installed package's declarations (`src/reference/`). A test compiles every TypeScript example of the package pages against the published packages.

## Search

`/search.json` lists every page, heading, component and reference name (`src/pages/search.json.ts`); the dialog in the top bar fetches it when it first opens, and `/` or Ctrl+K opens it. The link check covers its addresses too.

## Published sections

`PUBLISHED` in `src/nav.ts` lists the sections the build includes; a section left out stays in `src/content/pages/` but is not built, and the pages that remain must not link to it. To bring `developers` back, add it to that list, put its link back in `FOOTER_LINKS`, and restore the home page from `content-held/home-with-developers.mdx`. The Spec and Catalog links of the top bar and footer show with it.

## Publishing

Every pull request merged into `main` is published to GitHub Pages. Pull request titles follow Conventional Commits.

## License

Site code and content: [MIT](LICENSE). The Shelves Labs logo (`public/assets/img/shelves-labs*.png`, `favicon-*.png`, `apple-touch-icon.png`) is the project's own mark, the organization avatar, and is not covered by that license grant. For the linked projects, each repository's LICENSE file is authoritative: the code is MIT, the plugin template MIT-0 and the SHPS spec text CC-BY-4.0.
