---
nav: The API from 5.0 to 5.2
description: "What @deck-shelves/api 5.1 and 5.2 add to 5.0, which Deck Shelves runs each contract, and how one plugin works on all of them."
---

# The API from 5.0 to 5.2

[`@deck-shelves/api`](/packages/deck-shelves-api/) 5.1 and 5.2 only add to 5.0. A plugin built with an earlier 5.x package has nothing to change.

## Which Deck Shelves runs what {#where}

**Deck Shelves 3.5 runs contract 5.0. No release of Deck Shelves runs 5.1 or 5.2 yet.** The package is published ahead of the plugin, so that a plugin can be written and tested against the new members. On a Deck today, a member this page describes is `undefined`, and a new part of a descriptor is ignored unless its section says otherwise.

| Contract | Runs in |
|---|---|
| 5.0 | Deck Shelves 3.5 |
| 5.1 and 5.2 | No release yet |

`api.getEnvironment().contractVersion` gives the contract a plugin is running on.

## Name your range first {#range}

`register` fills in a missing `apiRange` from the version of the package you built with. Built with 5.2, that is `>=5.2.0 <6.0.0`, and **Deck Shelves 3.5 refuses the integration**. Name the range yourself, and look for each newer member before calling it:

```ts
import { type DeckShelvesPublicAPI, register } from "@deck-shelves/api";

declare function currentPicks(): Promise<number[]>; // app ids, first place first
declare function onPicksChanged(listener: () => void): void;

const PICKS = "game-club/current";

function refreshPicks(api: DeckShelvesPublicAPI) {
  if (api.refreshShelfSource) return api.refreshShelfSource(PICKS);
  // Contract 5.0: refresh each shelf on the source.
  for (const { id, source } of api.getShelves()) {
    if (source.type === "external" && source.sourceId === PICKS) api.refreshShelf(id);
  }
}

const off = register({
  name: "game-club",
  apiRange: ">=5.0.0 <6.0.0",
  onMount(api) {
    api.registerShelfSource({
      id: PICKS,
      displayName: "Club picks",
      resolve: async (limit) => (await currentPicks()).slice(0, limit),
    });
    onPicksChanged(() => refreshPicks(api));
  },
});

// Call off() when your plugin unloads.
```

The types describe 5.2, so the compiler does not warn about a call that 5.0 lacks. [A check in your tests](#testing) does.

## What 5.1 adds {#v5-1}

| Member | What it is for |
|---|---|
| `refreshShelfSource(sourceId)` | Says that a source of yours has other games now, for every shelf that uses it, in place of one `refreshShelf` per shelf |
| `getShelfResult`, `subscribeShelfResult` | [What a shelf shows](#shelf-result), a page at a time, and each change to it |
| `parameters` on a shelf source | [Values the user sets](#parameters) on each shelf over the source |
| `options` on a filter alias | The same shapes, for the options a filter type reads |
| `getCapabilities()` | [What the running Deck Shelves does](#capabilities) with each kind of provider |
| `explainShelfGame(shelfId, appid)` | Why a game is or is not on a shelf, stage by stage |
| `registerBadgeProvider` | Short labels for games, such as "Club pick", asked for many games in one call |
| `subscribe` on a statistics provider | Says that its entries changed |
| `provenance` and `confidence` on a recommendation | Where it comes from, and whether it rests on what was observed or on an estimate |
| `OFFICIAL_SEMANTICS` | The official meanings a history metric's `semantic` may name, three of them new: the longest session, the average session and the time by month |
| `owner` on every `getRegistered*` entry, `status` on `getIntegrations` | Who registered what, and whether each integration is mounted |
| `unlimited` on a shelf and a smart shelf | True on one that shows every game of its result |
| `data`, `sizes`, `places` and more on a widget | What a widget draws and where it fits. Widgets are still only registered and listed |

`registerTranslations` returns the call that takes the texts back out. On 5.0 it returns nothing, so call it as `remove?.()`.

### What a shelf shows {#shelf-result}

`subscribeShelfResult` calls back twice when a shelf's games change: with the earlier result, now `stale`, while the shelf resolves again, then with the new one. To follow settled results only, skip the first:

```ts
import type { DeckShelvesPublicAPI } from "@deck-shelves/api";

export function followSettled(
  api: DeckShelvesPublicAPI,
  shelfId: string,
  show: (ids: ReadonlyArray<number>) => void,
) {
  return api.subscribeShelfResult?.(shelfId, (result) => {
    if (!result.stale) show(result.ids);
  });
}
```

A subscription keeps the shelf resolved, so end it once you no longer need it. `getShelfResult` reads what Deck Shelves already holds and gives `null` when it holds nothing. A page has at most 100 games.

### Parameters of a source {#parameters}

A parameter is data: `boolean`, `number`, `enum`, `string` or `set`, with a default. Your plugin draws nothing, and `resolve` receives a value for each one.

```ts
import type { ExternalShelfSourceDescriptor } from "@deck-shelves/api";

declare function picksOf(places: number, played: boolean): number[];

export const clubPicks: ExternalShelfSourceDescriptor = {
  id: "game-club/current",
  displayName: "Club picks",
  parameters: [
    { name: "places", label: "Places", type: "number", min: 5, max: 50, step: 5, default: 10 },
    { name: "played", label: "Include played games", type: "boolean", default: true },
  ],
  resolve(limit, params) {
    const places = Number(params?.places ?? 10);
    const played = params?.played !== false;
    return picksOf(places, played).slice(0, limit);
  },
};
```

Contract 5.0 ignores `parameters` and passes the limit alone, so handle a missing `params`, as above.

### Ask what is acted on {#capabilities}

A contract says what can be registered. What a given Deck Shelves does with it comes from `getCapabilities()`: each kind of provider is `used`, or only `listed`. Read it before you spend work on something nobody will see.

```ts
import type { DeckShelvesPublicAPI } from "@deck-shelves/api";

export const drawsBadges = (api: DeckShelvesPublicAPI) =>
  api.getCapabilities?.().providers.badgeProvider === "used";
```

## What 5.2 adds {#v5-2}

| Member | What it is for |
|---|---|
| `displayName` on the integration | The name shown for your plugin, in place of `name` |
| `listed: false` on a filter or sort alias | [Retires it](#retiring): the editor stops offering it, and the shelves that use it go on |
| An empty `uses` on a field | A field only your own aliases read, which no editor lists |

An earlier contract ignores `displayName` and `listed`. An empty `uses` is different: **a contract before 5.2 refuses the whole provider for it**, so fill it in there.

```ts
import type { DeckShelvesPublicAPI, FieldDescriptor } from "@deck-shelves/api";

export function hiddenUses(api: DeckShelvesPublicAPI): FieldDescriptor["uses"] {
  const minor = Number(api.getEnvironment().contractVersion.split(".")[1]);
  return minor < 2 ? ["sort"] : [];
}
```

### Retiring a filter type {#retiring}

When a field now says better what a filter type of yours used to say, keep the alias, so the conditions users saved go on, and stop offering it:

```ts
import type { FilterAlias } from "@deck-shelves/api";

export const topPlaces: FilterAlias = {
  filterType: "game-club-top",
  displayName: "In the club's top places",
  listed: false,
  condition: {
    field: "club.place",
    operator: "lessThanOrEqual",
    value: { option: "places", default: 10 },
  },
};
```

## Test on every contract {#testing}

`@deck-shelves/api/testing` came with 5.1 and got stricter in 5.2. It runs in your unit tests, with no Deck Shelves: `checkIntegration` mounts the integration twice on a stand-in API and reports what Deck Shelves would refuse and what fails. The contract version you give decides which members the stand-in has, so one line per version finds a call that 5.0 lacks:

```ts
import type { DeckShelvesIntegration } from "@deck-shelves/api";
import { checkIntegration } from "@deck-shelves/api/testing";

export async function problemsOf(integration: DeckShelvesIntegration) {
  const versions = ["5.0.0", "5.1.0", "5.2.0"];
  const reports = await Promise.all(
    versions.map((contractVersion) => checkIntegration(integration, { contractVersion })),
  );
  return reports.flatMap((report) => report.problems);
}
```

Expect an empty list. The check says nothing of a missing `apiRange`, which `register` fills in later, so [name it](#range). It covers what runs during the mount: a member called later, such as `refreshPicks` above, needs a test of its own on `createStandInApi("5.0.0")`. A provider that passed the check of 5.1 may be `refused` by the one of 5.2, for a repeated field or an alias that reads a field you do not declare; Deck Shelves already refused it.

## Next {#next}

- [Every type and function](/packages/deck-shelves-api/reference/), each with the version it came in.
- [Extend Deck Shelves](/packages/extend-deck-shelves/), the guide on contract 5.0.
- [The full list of 5.1 and 5.2](https://github.com/shelveslabs/deck-shelves-api/blob/main/MIGRATING.md#from-50-to-51) and the [official semantics](https://github.com/shelveslabs/deck-shelves-api/blob/main/MIGRATING.md#official-semantics), in the repository.
