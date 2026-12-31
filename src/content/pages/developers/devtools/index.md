---
nav: In VS Code
description: Create, check, build, package and send ShelvesHub plugins from VS Code, VSCodium or Cursor with ShelvesHub DevTools.
---

# ShelvesHub DevTools for VS Code

ShelvesHub DevTools brings the plugin SDK into the editor. It works in VS Code, VSCodium, Cursor and other editors that run VS Code extensions. Every command runs the same `shps` you use in a terminal, so nothing here needs the editor: a project made with the extension builds and packages the same way without it.

## Install

- **VS Code:** search for **ShelvesHub DevTools** in the Extensions view, published by **shelveslabs**.
- **VSCodium, Cursor and other editors:** the same extension is on [Open VSX](https://open-vsx.org/extension/shelveslabs/shelveshub-devtools).
- **Offline:** every release on [GitHub](https://github.com/shelveslabs/devtools-vscode/releases) has the `.vsix`, with its SHA-256. Install it with **Extensions: Install from VSIX…**.

You need Node.js 26 or newer on your `PATH`. Pinning the tools in your project is recommended:

```sh
npm install -D @shelveshub/plugin-sdk @shelveshub/dev-host @shelveshub/conformance
```

Without them, the extension fetches the SDK and the conformance kit with `npx` when a command needs them, always in the `0.1.x` line it was built for, and tells you the first time.

## Quickstart

1. Run **ShelvesHub: Create New Plugin** from the Command Palette. Pick a folder, an id (reverse DNS, such as `io.github.you.my-plugin`), a name, **Frontend only** or a backend in Rust, Python or Node.js, and a license.
2. Open the new folder and run `npm install`.
3. Open the **ShelvesHub** view in the activity bar. Your plugin is there, with its manifest, services, diagnostics, backends, dev host, tests, devices and packages.
4. **Start Dev Host** opens the simulator, as with `npm run dev`. Edit `src/index.tsx` and save: the simulator builds again and swaps the plugin in place.
5. **Validate** checks `shps.json`; the findings are in the Problems view, on the line they are about. Saving `shps.json` validates it too.
6. **Run Conformance** packs the plugin, writes the zip out into a fresh folder and runs the [conformance kit](/developers/conformance/) on that staged package, as it ships. A failure opens on the manifest field that declares what failed.
7. **Package** writes `shps-dist/<slug>-<version>.shps.zip`, its SHA-256 and `SHA256SUMS`.

The extension completes and checks `shps.json` with the SHPS schemas it carries, and compares the capabilities you ask for with the SHPS registry: an unknown name, a level the capability does not take, or a required capability that hosts only offer as experimental is flagged.

## What runs, and when

- **Opening a project only reads files.** The extension finds `shps.json` files and reads them as data. It never imports a config, installs, builds or runs a script to learn what a project is.
- **Everything that runs a tool needs a trusted workspace.** In a workspace you have not trusted, you get the projects, the manifest and the schema checks, and nothing runs.
- **No telemetry and no account.** The rules are the SDK's: fixed, versioned and tested, and nothing about your code leaves your machine.

## Tasks

The `shps` task type runs `validate`, `build`, `pack` and `dev` for a project, also from `tasks.json`:

```json
{ "type": "shps", "command": "dev", "project": "plugins/weather" }
```

## Next

- [Add SHPS support to an existing project](/developers/devtools/adopt-existing/)
- [Send a build to a device](/developers/devtools/devices/)
- [Troubleshooting](/developers/devtools/troubleshooting/)
