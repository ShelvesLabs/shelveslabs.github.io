---
layout: home
description: Shelves Labs builds Deck Shelves, ShelvesHub and SHPS, the plugin spec behind them. Sources, not a store.
---

::: hero
# Shelves Labs

Open-source tools for the Steam gaming UI: a Home screen you shape yourself, a host that runs it alongside other plugins, and an open plugin spec so others can build on the same ground.

::: buttons
- [Build a plugin](developers/index.md)
:::
:::

## The family

::: cards
- **Deck Shelves**: Your Steam Home, your way. Custom shelves, cards and a hero on the Steam Home screen, with full gamepad support.
- **ShelvesHub**: The plugin host. Runs Deck Shelves and other plugins in the Steam client.
- [SHPS](https://shelveslabs.github.io/shps/): The ShelvesHub Plugin Spec (draft). How a plugin is described, packaged, distributed and what it may ask of its host.
:::

## Sources, not a store

ShelvesHub never runs a plugin store. You choose **sources**: each source is a plain catalog file that points to packages hosted by their own authors.

- **No hosting.** Packages are downloaded from the author's own releases, then checked against their hash and signature.
- **No ranking, reviews or approvals.** Nobody submits plugins anywhere, and nobody decides which ones you see first.
- **No accounts and no install telemetry.**
- **One factory source, removable.** ShelvesHub ships with the [Shelves Labs catalog](https://shelveslabs.github.io/catalog/), which lists only the family's own plugins. You can remove it and add any other source with the same powers.

The full rules are in the spec: [the "Sources, not Store" policy](https://shelveslabs.github.io/shps/spec/00-no-store-policy.md).

## For plugin authors

Write a plugin for ShelvesHub: a short manifest, a frontend bundle and, if you need one, a backend.

::: cards
- [Start a new plugin](developers/new-plugin/index.md): Template, registration, UI and settings, an optional Python backend, tests, packaging and release.
- [Publish without a store](developers/publish.md): Sign a catalog, host it on any static host and share one link.
:::

> [!NOTE]
> The developer guides are a preview: the spec, the host contract and the tools they describe are drafts and may still change.

## Packages and the 3.5 line

The npm packages of the Deck Shelves 3.5 line, in pre-release, and what changes for the people who use the plugin.

::: cards
- [Packages](packages/index.md): The UI library, the Deck Shelves API, local data, the Deck Shelves core and the QuickLayer core, each with its install command and a first example.
- [Migrating the API from 4 to 5](packages/migrating-api-4-to-5.md): For plugins that extend Deck Shelves: what stays, what changes and what goes.
- [Deck Shelves 3.5 beta](deck-shelves/index.md): What the new line changes for the people who use it.
:::

## Licenses

Each repository's LICENSE file is authoritative: the code is MIT, the plugin template MIT-0 (no attribution needed in your plugin) and the SHPS spec text CC-BY-4.0.
