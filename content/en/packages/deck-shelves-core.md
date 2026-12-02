---
nav: Deck Shelves core
description: "@deck-shelves/core: the code the official Deck Shelves editions share. Published for those editions alone."
---

# @deck-shelves/core

The implementation the official Deck Shelves editions share: the part of the plugin that does not depend on where it runs. Each edition passes it the ports it fills for its place and ships it in its own build, next to the Python backend the package carries.

> [!IMPORTANT]
> The package is published for the official editions alone. It is not a framework for other plugins or editions, and its entries change when the editions do. A plugin reaches Deck Shelves through [`@deck-shelves/api`](deck-shelves-api.md).

## Install

```sh
pnpm add @deck-shelves/core@next
```

The version is 0.1.0-beta.1. The core holds the settings and the user's state, the shelves and their rules, the screens, the runtime of the public API, and the history behind the Rewind shelf.

## First use

An edition starts the core from `@deck-shelves/core/integrations` with the ports it has bound. A port it leaves out is unavailable, and the features that need it stay off; `unavailable` lists them:

```ts
import { PORTS_VERSION, unavailable } from "@deck-shelves/core/integrations";

// Everything an empty set of bindings leaves unfilled, as `port` or `port.member`.
console.log(PORTS_VERSION, unavailable({}));
```

## Entries

| Entry | What an edition takes from it |
|---|---|
| `@deck-shelves/core` | The types of the ports, their errors and the settings reader |
| `@deck-shelves/core/integrations` | The start over the ports, the ports version and their kit |
| `@deck-shelves/core/presentation` | The screens the start draws; the only entry that loads React and the UI library |
| `@deck-shelves/core/texts/*` | The screens' catalogs, one JSON per language |

## Links

- [npm](https://www.npmjs.com/package/@deck-shelves/core)
- [Repository](https://github.com/shelveslabs/deck-shelves-core)
- [README](https://github.com/shelveslabs/deck-shelves-core#readme): the build, the backend and the attributes a theme can select.
