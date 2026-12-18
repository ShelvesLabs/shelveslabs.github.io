---
nav: Quickstart
description: Create a native ShelvesHub plugin from the minimal template and run it in the simulator.
---

# Quickstart: a new plugin

This guide creates a **native** plugin, written for the HostApi and the ShelvesHub Plugin Spec. The template is minimal: one Quick Access Menu panel drawn with the `@shelveslabs/ui` components, with a switch and a button. Add a backend, settings and tests when you need them.

You need Node.js 26 or newer, with npm or pnpm. The commands use npm; pnpm works the same, with `pnpm` in place of `npm run` (`pnpm install`, `pnpm dev`).

## Create the project

Pick one of the two ways. Both give you the same files.

### From the command line

```sh
npx @shelveshub/plugin-sdk init my-plugin --id io.github.me.my-plugin --name "My Plugin" --author "Me"
```

```sh
cd my-plugin
```

```sh
npm install
```

- `--id` is your plugin id: reverse DNS, lowercase, and it never changes. Use a domain or a repository you control, such as `io.github.<user>.<plugin>`. Without it, the id is `org.example.<folder name>`.
- The command copies the template and fills in the id, name, author and the slug (the last segment of the id). It asks for the license (MIT by default); `--license <spdx>` answers it up front.

### From the template repository

Open [shelveslabs/plugin-template](https://github.com/shelveslabs/plugin-template), choose **Use this template**, create your repository and clone it. Then replace the `__SHPS_*__` placeholders (id, slug, name, author, year) in its few files and run `npm install`.

## What you get

```text
my-plugin/
├── shps.json        the manifest, in its short authoring form
├── package.json     four scripts: build, dev, check and package
├── src/index.tsx    bootPlugin + one Quick Access panel drawn with @shelveslabs/ui
├── README.md
├── LICENSE          the license you chose (the template itself is MIT-0)
└── .gitignore
```

The template is MIT-0 so it can be copied without attribution; `shps init` writes MIT into the new plugin unless you pick another license.

No config files, no helper folders. [Project layout](/developers/new-plugin/project-layout/) explains each file.

## Run it

```sh
npm run dev
```

The script fetches the simulator (`@shelveshub/dev-host`) on demand, builds your plugin, starts the simulator on `http://127.0.0.1:4870` and opens it in your browser. When it works you see a browser copy of a Steam Deck screen:

1. Press **Q** (or use the Quick Access button) to open the Quick Access Menu, and pick the ShelvesHub tab. Your plugin is in its list.
2. Open it from its row. The panel shows your plugin's name, an **Enabled** switch and a **Say hello** button; the button raises a toast. The eye on the plugin's row pins a tab of its own for it in the menu.
3. Open `src/index.tsx`, change the note under the header and save. The simulator builds again, runs your plugin's teardown and swaps the new bundle in, without reloading the page.

If a build fails, the plugin's page in the simulator shows the end of the build output beside the plugin, with a button to copy it, and keeps running the previous build. [Testing](/developers/new-plugin/testing/#the-simulator) covers the rest of the simulator.

## Check and package

```sh
npm run check
```

```sh
npm run package
```

`check` validates `shps.json` and the files it references. `package` writes `shps-dist/<slug>-<version>.shps.zip` and `SHA256SUMS`, after showing the values it filled in and asking you to confirm. [Packaging and signing](/developers/new-plugin/packaging/) goes on from there.

## Pin the tools (recommended)

```sh
npm install -D @shelveshub/plugin-sdk @shelveshub/dev-host
```

The `dev`, `check` and `package` scripts fetch the tools on demand; as dev dependencies they are pinned, and the scripts use that version. Besides `validate` and `pack`, the SDK writes and verifies `SHA256SUMS`, signs releases and writes your bundle's third-party notices. `shps dev` starts the same simulator from a project that has it installed.

You can also package by hand: a `.shps.zip` holds the manifest at its root, the files it references and a `SHA256SUMS` file, as [spec chapter 05](https://shelveslabs.github.io/shps/spec/05-manifest.md) describes.

## Grow it when you need to

| You need | Guide |
|---|---|
| to understand registration and teardown | [Registering with the host](/developers/new-plugin/registering/) |
| settings, your own page, game art, the family look | [UI and settings](/developers/new-plugin/ui-and-settings/) |
| the main menu, the Home, cards beside the Quick Access Menu | [Steam surfaces](/developers/new-plugin/surfaces/) |
| your texts in the client's language | [Languages](/developers/new-plugin/languages/) |
| files, network or tools outside the Steam context | [Backend](/developers/new-plugin/backend/) |
| something the host has no capability for yet | [Own integrations](/developers/new-plugin/own-integrations/) |
| unit tests and the conformance kit | [Testing](/developers/new-plugin/testing/) |
| a package to release | [Packaging and signing](/developers/new-plugin/packaging/) |

Three small plugins written like the template show one thing each, with a test: [`first-panel`](https://github.com/shelveslabs/examples/tree/main/plugins/first-panel), [`first-setting`](https://github.com/shelveslabs/examples/tree/main/plugins/first-setting) and [`first-backend`](https://github.com/shelveslabs/examples/tree/main/plugins/first-backend). Every optional piece is already wired together in the [full example](https://github.com/shelveslabs/examples/tree/main/plugins/full-plugin), a complete plugin that runs in the simulator. Read it and copy from it; do not start from it.
