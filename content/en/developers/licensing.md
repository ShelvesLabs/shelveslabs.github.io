---
nav: Licenses
description: What your bundle carries from the packages it embeds, the shps notices command, the license comment of our libraries, and what the template's MIT-0 means for your code.
---

# Licenses

## Ship the notices with your bundle

Add `--metafile=dist/meta.json` to the template's `build` script, and a `notices` script:

```json
"scripts": {
  "build": "esbuild src/index.tsx --bundle --format=iife --target=chrome120 --minify --jsx=automatic --alias:react=@shelveslabs/ui/host-react --alias:react/jsx-runtime=@shelveslabs/ui/host-react/jsx-runtime --metafile=dist/meta.json --outfile=dist/index.js",
  "notices": "npx --yes -p @shelveshub/plugin-sdk shps notices dist/meta.json",
  "package": "npx --yes -p @shelveshub/plugin-sdk shps pack"
}
```

```sh
npm run build
```

```sh
npm run notices
```

```sh
npm run package
```

With pnpm, `pnpm build`, `pnpm notices` and `pnpm package`.

`--metafile` makes esbuild record which files went into `dist/index.js`. `shps notices` reads that record and writes `THIRD_PARTY_NOTICES.md` at the project root: a table of every package the bundle embeds, with its version and license, then each package's license text and the notices file it ships. `shps pack` adds the file to the package without `--include`.

Run it whenever your bundle embeds a package, ours included. The template's bundle, about 60 KB, already embeds two: `bootPlugin` comes from `@shelveshub/host` and the panel's components from `@shelveslabs/ui`, and it carries both license comments. A package with no license, or no license file, stops the command and nothing is written; `--license-file <package>=<file>` supplies the text, and `--allow MIT,ISC,…` refuses any license outside your list.

## What a bundle carries

| You import | What goes into `dist/index.js` | License | Notices it ships |
|---|---|---|---|
| `bootPlugin` from `@shelveshub/host` | that function alone | MIT | none |
| components or helpers from `@shelveslabs/ui` | the parts you import, with their styles and icons | MIT | `THIRD_PARTY_NOTICES`: the icons follow Lucide (ISC, with parts from Feather, MIT) and Tabler Icons (MIT) |
| the lifecycle client of `@deck-shelves/api` | the client | MIT | none |
| `bindHostReact` and the stand-in the build aliases `react` to, from `@shelveslabs/ui/host-react` | the stand-in that hands the host's React to your code | MIT | none |
| React and Steam's components | nothing: the host provides them at run time | n/a | n/a |

An `import type` leaves nothing in the bundle.

## The license comment

```js
/*! @shelveshub/host 2.0.0 | MIT License | (c) 2026 Jonathan Santos */
```

Every script that `@shelveslabs/ui`, `@shelveshub/host` and `@deck-shelves/api` publish starts with a comment like this one: the package, its version, its license and its copyright holder. The `/*!` marks a legal comment, which esbuild keeps when it bundles and minifies; by default it moves the comment to the end of `dist/index.js`, once per package.

Leave esbuild's `--legal-comments` alone, or set it to `external`: that writes the comments to `dist/index.js.LEGAL.txt`, which `shps pack` also puts in the package. `none` drops them. The comment names the license; the text itself travels in `THIRD_PARTY_NOTICES.md`.

## Your own license

The template is MIT-0: you may use, change and relicense the code `shps init` gives you, with no attribution. `shps init` asks for your license (MIT by default), writes its text to `LICENSE` and sets `license` in `package.json`; `shps pack` refuses a package without one.

MIT-0 covers the template's files only. The packages your bundle embeds keep their own licenses whatever you choose for your code, so their comments and their notices file stay with every copy you publish.
