---
nav: Developers
description: Build, test, package and publish plugins for ShelvesHub.
---

# Build plugins for ShelvesHub

ShelvesHub is a host for the Steam gaming UI. A plugin is a frontend bundle that the host injects into Steam, plus an optional backend process, described by a manifest (`shps.json`) that follows the [ShelvesHub Plugin Spec (SHPS)](https://shelveslabs.github.io/shps/).

::: cards
- [Start a new plugin](new-plugin/index.md): Native plugin from a template: register with `bootPlugin`, draw your panel, declare settings, add a Python backend if you need one, then test, pack, sign and release.
:::

## By task

- **Create a plugin:** [Quickstart](new-plugin/index.md), then [Project layout](new-plugin/project-layout.md).
- **Change it and see the result:** run it in the simulator, which builds again on every save, in [Testing](new-plugin/testing.md#the-simulator).
- **Add a setting:** declare it in `shps.json`, in [UI and settings](new-plugin/ui-and-settings.md#declared-settings).
- **Add a backend:** a Python process your panel can call, in [Backend](new-plugin/backend.md).
- **Package it:** build, pack and sign in [Packaging and signing](new-plugin/packaging.md).
- **Publish it in a source:** release it and list it in a catalog, in [Releasing and being found](new-plugin/releasing.md) and [Publish](publish.md).

New to the vocabulary? Read [Concepts](concepts.md) first.

## How plugins run in ShelvesHub

1. **Find.** The user adds a source (a catalog URL), installs from a file or URL, or uses the factory source.
2. **Check.** The hub downloads the package from the author's URL into a staging folder, verifies the SHA-256 and the publisher signature, and extracts it safely.
3. **Confirm.** The **manifest inside the package** is the authority. The hub shows the source, the author, the compatibility level, the capabilities, the privileges and any surface conflicts before anything runs.
4. **Run.** The frontend bundle is injected into Steam and registers itself through the host API. The backend, if any, starts as its own process, as the user, with its own folders.
5. **Stop.** On disable, uninstall, update or hub stop, the plugin's teardown runs exactly once and the host removes everything the plugin registered.

Each plugin's panel opens from its row in the ShelvesHub tab of the Quick Access Menu, and the eye on that row pins a tab of its own for the plugin. Every plugin gets its own logs and failure boundary: an exception closes only that plugin. A plugin can also add main menu entries, pages, Home sections and cards beside the Quick Access Menu; where two plugins want the same area, the one installed first wins until the user reorders them.

> [!NOTE]
> The spec, the host contract 2.0, the SDK, the template, the simulator and the conformance kit are drafts and may still change.

## Publish without a store

There is no store to submit to. You publish a release in your own repository, and you (or anyone) list it in a **catalog**: a static JSON file that users add to ShelvesHub as a source.

- Your package is downloaded from **your** release, verified against **your** key.
- A catalog only points to packages. It cannot grant capabilities or privileges: the manifest in the package decides.
- The Shelves Labs factory source lists only family plugins. To be found, publish your own catalog and share its link.

See [Publish](publish.md) for the full walkthrough.

## What you need

- Node.js 26 or newer, with npm or pnpm.
- A GitHub repository (or any place that serves release files over HTTPS).
- [minisign](https://jedisct1.github.io/minisign/) to sign packages and catalogs.
- Python 3.11 or newer, only if your plugin has a Python backend.
