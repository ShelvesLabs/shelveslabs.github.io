---
nav: Deck Shelves API
description: "@deck-shelves/api: the TypeScript API plugins use to extend Deck Shelves, the contract of Deck Shelves 3.5."
---

# @deck-shelves/api

The TypeScript API for integrating with Deck Shelves. A plugin registers shelf sources, data providers with typed fields, order providers, saved filters, import and export handlers, search and side-menu entries, statistics and recommendation providers, and history providers that answer questions about a period. Deck Shelves filters and sorts on the fields itself, so stored shelves never hold plugin code.

Deck Shelves 3.5 runs contract 5.0. The package is ahead of it: [The API from 5.0 to 5.2](/packages/api-5-1-and-5-2/) has what 5.1 and 5.2 add, which no release of Deck Shelves runs yet. Version 4.x stays on npm as the contract of Deck Shelves 3.4.x; coming from it, read [Migrating from 4 to 5](/packages/migrating-api-4-to-5/).

## Install

```sh
pnpm add @deck-shelves/api
```

The package has no runtime dependencies and ships ESM and CJS builds with their type declarations.

## First use

Register an integration, and from `onMount` give Deck Shelves a data provider:

```ts
import { type DataCell, register } from "@deck-shelves/api";

declare function fetchPlaces(
  ids: readonly string[],
  signal: AbortSignal,
): Promise<Record<string, number>>; // app id -> place on the club's list

const off = register({
  name: "my-plugin",
  version: "1.0.0",
  apiRange: ">=5.0.0 <6.0.0", // without it, Deck Shelves 3.5 refuses the integration
  onMount(api) {
    api.registerDataProvider({
      id: "club",
      displayName: "Game club",
      fields: [
        {
          id: "club.place",
          scope: "game",
          type: "number",
          displayName: "Club place",
          uses: ["filter", "sort"],
          dependsOnAccount: false,
        },
      ],
      async resolve(query, signal) {
        const places = await fetchPlaces(query.entities, signal);
        const cells: Record<string, Record<string, DataCell>> = {};
        for (const id of query.entities) {
          const place = places[id];
          cells[id] = {
            "club.place": place === undefined ? { known: false } : { known: true, value: place },
          };
        }
        return { cells, complete: true };
      },
    });
  },
});

// Call off() when your plugin unloads.
```

The user can then keep a shelf of the games in the club's first ten places, or sort a shelf by `club.place`. `register` works whether Deck Shelves loaded before or after your module.

A provider's `aliases` read a filter type or a sort key as conditions and orders on its fields. Each may carry a `displayName`, the name the editor shows in place of the id; a text registered under `integration_<id>` translates it. [Migrating from 4 to 5](/packages/migrating-api-4-to-5/#filter-types-and-sort-options-as-aliases) shows them in full.

Context providers, widgets and shelf renderers are registered and listed, and have no effect yet.

[Extend Deck Shelves](/packages/extend-deck-shelves/) goes on from here, one step per thing a plugin can offer.

## Versions

An integration states the contract versions it works with in `apiRange`, such as `">=5.0.0 <6.0.0"`; Deck Shelves 3.5 mounts it only when the running contract is in range. Always name it: left out, `register` fills in a range from the package's own version up to the next major, so a plugin built with 5.1 or 5.2 is refused by Deck Shelves 3.5. Inside the range, look for a member before calling it when it is newer than the lower bound.

A pre-release contract, such as `5.1.0-rc.1`, satisfies only a range that names a pre-release of the same version, for example `>=5.1.0-0 <6.0.0`.

## Links

- [Reference](/packages/deck-shelves-api/reference/): every function and type, with the version each came in.
- [Extend Deck Shelves](/packages/extend-deck-shelves/), the guide.
- [The API from 5.0 to 5.2](/packages/api-5-1-and-5-2/): what came after 5.0, and how one build works on every contract.
- [npm](https://www.npmjs.com/package/@deck-shelves/api)
- [Repository](https://github.com/shelveslabs/deck-shelves-api)
- [README](https://github.com/shelveslabs/deck-shelves-api#readme): every surface, errors and the `register` options.
- [Migrating from 4 to 5](/packages/migrating-api-4-to-5/)
