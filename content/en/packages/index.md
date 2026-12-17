---
nav: Overview
description: The npm packages of the Deck Shelves 3.5 line: the UI library, the Deck Shelves API, local data, the Deck Shelves core and the QuickLayer core.
---

# Packages

The packages of the Deck Shelves 3.5 line; each page gives the command and a first example. The UI library is in pre-release and installs from the `next` tag; the others install from `latest`.

| Package | Version | For |
|---|---|---|
| [`@shelveslabs/ui`](ui.md) | 1.0.0-beta.1 | Plugin authors who draw inside the Steam client |
| [`@deck-shelves/api`](deck-shelves-api.md) | 5.0.0 | Plugins that extend Deck Shelves |
| [`@shelveslabs/data`](data.md) | 0.1.0 | Plugins that keep local data |
| [`@deck-shelves/core`](deck-shelves-core.md) | 0.1.0 | The official Deck Shelves editions |
| [`@shelveslabs/quicklayer-core`](quicklayer-core.md) | 0.1.0 | The QuickLayer editions |

::: cards
- [UI library](ui.md): Design tokens, CSS and React components that join Steam's gamepad navigation.
- [Deck Shelves API](deck-shelves-api.md): Register data, shelf sources, history and more with Deck Shelves.
- [Migrating the API from 4 to 5](migrating-api-4-to-5.md): What stays, what changes and what goes in the 5.0 contract.
- [Data](data.md): Datasets, transactions, backups and history, kept on the device.
:::

The libraries under them have sites of their own: [`@open-gaming-tools/steam`](https://open-gaming-tools.github.io/steam/), which reads the Steam client, and [`@open-gaming-tools/game-criteria`](https://open-gaming-tools.github.io/game-criteria/), the game fields, filters and sorts, at Open Gaming Tools; and [`@santojon/resolver`](https://santojon.github.io/resolver/), the engine that applies them.

## Installing a pre-release

```sh
pnpm add @shelveslabs/ui@next
```

`@next` follows the newest pre-release; a version number such as `@shelveslabs/ui@1.0.0-beta.1` pins one. `npm install` takes the same names.

> [!NOTE]
> A package's README is its detailed reference. These pages cover what the package is, how to install it and a first use.
