---
nav: Project layout
description: The few files of the minimal template, the short manifest and what packing fills in.
---

# Project layout

The template has the files every plugin needs and nothing else.

| File | What it is |
|---|---|
| `shps.json` | the manifest, in its short authoring form |
| `package.json` | four scripts: `build` (one `esbuild` command with the JSX and alias flags, no config file), `dev` (the simulator, which builds again on every save), `check` (`shps validate`) and `package` (`shps pack`). The tools behind `dev`, `check` and `package` run on demand with `npx`; adding `@shelveshub/plugin-sdk` and `@shelveshub/dev-host` as dev dependencies pins their versions. It depends on `@shelveshub/host`, whose `bootPlugin` goes into the bundle, on `@shelveslabs/ui` for the panel's components, and on esbuild to build |
| `src/index.tsx` | `bootPlugin` imported from `@shelveshub/host`, then one Quick Access panel drawn with `@shelveslabs/ui` components: a header, a switch and a button |
| `README.md` | a short readme for your plugin |
| `LICENSE` | MIT-0, so code generated from the template carries no attribution requirement. Replace it with your own license ([Licenses](/developers/licensing/)) |
| `.gitignore` | ignores `node_modules/`, `dist/` and the packer output |

## The short manifest

You write only what cannot be guessed:

```json
{
  "id": "io.github.me.my-plugin",
  "name": "My Plugin",
  "entrypoints": { "frontend": "dist/index.js" }
}
```

Everything else has a default, or is filled in when you pack:

| Field | When you leave it out |
|---|---|
| `version` | taken from `package.json` |
| `compat` | `native` |
| `privileges` | `user` |
| `host.apiRange` | the range of the current contract |
| `platforms` | every desktop platform; Linux only, with a warning, when the plugin ships native code |
| `capabilities` | **inferred** by a static scan of your built bundle and `src/` (for example `host.qam.registerPanel` gives `ui.qam`), added to what you declared |
| `surfaces`, `routes.register` | literal surface ids and route paths found in the code |

The `package` script (`shps pack`) lists every resolved value, asks you to confirm (`--yes` in CI; without a terminal and without `--yes` it refuses), and writes the **complete** manifest into the package, which hosts read. It never edits your own `shps.json`. Set a field yourself when the default or the inference is wrong, for example to narrow `platforms` or to mark a capability `optional`.

Check the manifest at any time:

```sh
npm run check
```

## The bundle

The `build` script writes `dist/index.js`: one classic-script bundle of about 60 KB.

- **React comes from the host.** The bundle ships no React. The two `--alias` flags of `build` send every `react` import, yours and the library's, to a stand-in in `@shelveslabs/ui/host-react`, and `bindHostReact(host.React, host.jsx)` points it at the host's React first thing at boot, so your components render inside Steam's tree. Write components and hooks as in any React project; [UI and settings](/developers/new-plugin/ui-and-settings/#shelveshub-ui) has the details.
- **The components come from `@shelveslabs/ui`.** `ShProvider` scopes the library's styles to your plugin (`css={libraryCss}`) and hands `host.ui` to the rows and buttons, which join Steam's gamepad navigation through it.
- **The packages carry their licenses.** The build takes `bootPlugin` from `@shelveshub/host` and the components the panel uses from `@shelveslabs/ui`, each with its license comment kept at the end of the file; see [Registering with the host](/developers/new-plugin/registering/) and [Licenses](/developers/licensing/).

## What you add later

| Piece | Where it goes | Guide |
|---|---|---|
| declared settings, your own page, more of `@shelveslabs/ui` | `shps.json`, `src/` | [UI and settings](/developers/new-plugin/ui-and-settings/) |
| a main menu entry, Home sections, cards beside the menu | `surfaces` and `capabilities` in `shps.json`, `src/` | [Steam surfaces](/developers/new-plugin/surfaces/) |
| translations | `locales` in `shps.json`, your catalogs in `src/` | [Languages](/developers/new-plugin/languages/) |
| a Python backend | `backend/main.py` and a `backend` block in `shps.json` | [Backend](/developers/new-plugin/backend/) |
| unit tests and the conformance kit | `tests/` | [Testing](/developers/new-plugin/testing/) |
| an icon | `assets/`, `icon` in `shps.json` | [Concepts](/developers/concepts/#the-shps-manifest) |
| a release workflow | `.github/workflows/` | [Releasing and being found](/developers/new-plugin/releasing/) |

The [full example](https://github.com/shelveslabs/examples/tree/main/plugins/full-plugin) has all of them but the release workflow, ready to copy; the releasing guide describes that one step by step.
