---
nav: Extend Deck Shelves
description: "A guide to @deck-shelves/api: register an integration, add a shelf source, give fields to filters and sorts, name a filter and a sort, answer about a period, and handle errors and versions."
---

# Extend Deck Shelves

This guide builds one integration step by step with [`@deck-shelves/api`](/packages/deck-shelves-api/). It belongs to a made-up plugin, Game club, that knows which games a club is playing and in which place. Each step stands alone, so take only the ones your plugin needs.

Everything a plugin offers is data or a function Deck Shelves calls. A shelf the user saves never holds your code, and it keeps its settings when your plugin is off.

## Register the integration {#register}

```ts
import { type DeckShelvesPublicAPI, register } from "@deck-shelves/api";

function mount(api: DeckShelvesPublicAPI) {
  // Every registration below goes here.
}

const off = register(
  { name: "game-club", version: "1.0.0", apiRange: ">=5.0.0 <6.0.0", onMount: mount },
  { onError: (error) => console.warn(`[game-club] ${error.code}: ${error.message}`) },
);

// Call off() when your plugin unloads.
```

`register` works whether Deck Shelves loaded before or after your plugin. Deck Shelves calls `onMount` again each time it restarts or updates, and drops what you registered when it unloads, so register everything inside `onMount` and nowhere else.

## A shelf source {#shelf-source}

The simplest thing to offer: a list of games, in your order.

```ts
import type { DeckShelvesPublicAPI } from "@deck-shelves/api";

declare function currentPicks(): Promise<number[]>; // app ids, first place first

export function addSource(api: DeckShelvesPublicAPI) {
  api.registerShelfSource({
    id: "game-club/current",
    displayName: "Club picks",
    async resolve(limit) {
      return (await currentPicks()).slice(0, limit);
    },
  });
}
```

The user finds "Club picks" among the sources of the shelf editor, and can filter, sort and combine it like any other. When the list changes, call `api.refreshShelf(shelfId)` for the shelves that show it.

Prefix your ids with your plugin's name. Two plugins may both have a `current`.

## Fields for filters and sorts {#fields}

A source answers "which games". A data provider answers "what do you know about these games", and Deck Shelves does the filtering and sorting.

```ts
import type { DataCell, DeckShelvesPublicAPI } from "@deck-shelves/api";

declare function fetchPlaces(
  ids: readonly string[],
  signal: AbortSignal,
): Promise<Record<string, number>>; // app id -> place on the club's list

const cellOf = (place: number | undefined): DataCell =>
  place === undefined ? { known: false } : { known: true, value: place };

export function addFields(api: DeckShelvesPublicAPI) {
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
      const cells = Object.fromEntries(
        query.entities.map((id) => [id, { "club.place": cellOf(places[id]) }]),
      );
      return { cells, complete: true };
    },
  });
}
```

Three rules keep a provider honest and fast:

- **Answer for every game in one call.** `query.entities` may hold the whole library.
- **Say `{ known: false }` when you do not know.** An unknown value is not zero: a game with one is left out of a condition that needs the value.
- **Stop when `signal` aborts.** The answer is no longer wanted.

Give the provider a `subscribe` to say when values change, with the entities and fields to ask for again; leaving a list out means all of them.

## A filter type and a sort of your own {#aliases}

A field already shows in the editor with its operators. When a ready-made question reads better, such as "In the club's top places", add an alias. It is plain data that says how the filter reads as conditions on your fields.

```ts
import type { FilterAlias, SortAlias } from "@deck-shelves/api";

export const topPlaces: FilterAlias = {
  filterType: "game-club-top",
  displayName: "In the club's top places",
  condition: {
    field: "club.place",
    operator: "lessThanOrEqual",
    value: { option: "places", default: 10 },
  },
};

export const byPlace: SortAlias = {
  sortKey: "game-club-place",
  displayName: "Club place",
  parts: [{ field: "club.place" }],
};
```

Pass both in the provider's `aliases`. `option` reads a value stored with the user's condition, and `default` stands in when there is none. [Filter types and sort options as aliases](/packages/migrating-api-4-to-5/#filter-types-and-sort-options-as-aliases) has groups, choices and the rest.

## Answers about a period {#history}

If your plugin keeps a history, a history provider lets Deck Shelves ask about any span of time.

```ts
import type { DeckShelvesPublicAPI, HistorySpan } from "@deck-shelves/api";

declare const startedAt: number; // when the plugin began to record, in milliseconds
declare function meetingsBetween(span: HistorySpan): Promise<number>;
declare function historyRevision(): Promise<string>; // changes when the history does

export function addHistory(api: DeckShelvesPublicAPI) {
  api.registerHistoryProvider({
    id: "club",
    displayName: "Game club",
    metrics: [
      {
        id: "club.meetings",
        displayName: "Club meetings",
        kind: "count",
        unit: "meetings",
        schemaVersion: 1,
        scopes: ["device"],
      },
    ],
    async resolve(query) {
      const answer = {
        id: "club.meetings",
        observedAt: Date.now(),
        provenance: "Game club",
        revision: await historyRevision(),
      };
      const span = { from: Math.max(query.from, startedAt), to: query.to };
      if (span.from >= span.to) return [{ ...answer, status: "unknown", covered: [] }];
      const status = span.from === query.from ? "known" : "partial";
      return [{ ...answer, status, value: await meetingsBetween(span), covered: [span] }];
    },
  });
}
```

A period your history covers only in part is `partial`, with the spans it covers, and one from before it began is `unknown`. Never answer 0 for days you did not record. A metric can also be a duration, a ratio, a ranking, a series or a distribution.

## Texts {#texts}

`displayName` is one text. To follow the user's language, register a dictionary per locale with `api.registerTranslations(locale, texts)`; a text under `integration_<id>` translates the name of the filter type or the sort with that id. Start your other keys with your plugin's name, so they do not collide with another plugin's.

## Versions {#versions}

Everything in this guide works on contract 5.0, the one Deck Shelves 3.5 runs, and `apiRange` says so: `">=5.0.0 <6.0.0"` takes 5.0 and every later 5.x. Left out, the range starts at the version of the package you built with, and Deck Shelves 3.5 refuses a plugin that asks for 5.1 or later. [The API from 5.0 to 5.2](/packages/api-5-1-and-5-2/) has what came after, how to look for a newer member before you use it, and a check for your tests.

## Next {#next}

- [The API from 5.0 to 5.2](/packages/api-5-1-and-5-2/), for shelf results, source parameters, badges and more.
- [Every type and function of the package](/packages/deck-shelves-api/reference/), read from the published version.
- [Migrating from 4 to 5](/packages/migrating-api-4-to-5/), if your plugin already works with Deck Shelves 3.4.
