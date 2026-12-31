---
nav: Migrating the API 4 to 5
description: Move a plugin from @deck-shelves/api 4.x to 5.0, the contract of Deck Shelves 3.5, with the map from each 4.x member to its 5.0 counterpart.
---

# Migrating @deck-shelves/api from 4 to 5

Version 5.0 is the contract of Deck Shelves 3.5. A plugin now gives its data as typed fields, and
Deck Shelves filters and sorts on them itself, so filter types and sort options that ran plugin code
are gone. The 4.x package stays on [npm](https://www.npmjs.com/package/@deck-shelves/api/v/4.1.1),
and Deck Shelves 3.4.x is the last line on contract 4.

## What stays the same

Most of the API: shelf sources, the shelf, profile and settings reads, import and export, search,
the side menu, statistics, focus, asset URLs and translations. A plugin that uses nothing the
tables below list as changed or removed installs version 5, names `apiRange: ">=5.0.0 <6.0.0"` and
is done.

## Versions and `apiRange`

Deck Shelves 3.5 mounts an integration only when its `apiRange` accepts the running contract
version; one it refuses is listed in its diagnostics with the reason, and nothing of it is
registered. Deck Shelves 3.4.x does not read `apiRange`: it mounts every integration with API 4.

- Left out, `apiRange` is filled in by `register`: from the package's contract version up to the
  next major. The package is ahead of the 5.0 that Deck Shelves 3.5 runs, so a plugin that
  leaves the range out is refused: name it.
- The 4.x client hands no range, so Deck Shelves 3.5 refuses what it registers.
- A pre-release contract, such as `5.1.0-rc.1`, satisfies only a range that names a pre-release
  of the same version: `>=5.1.0-0 <6.0.0` does, and so does the range a pre-release client fills
  in; `>=5.1.0 <6.0.0` does not.
- A range is sets of comparators joined by `||`, the comparators of a set separated by spaces:
  `>=`, `>`, `<=`, `<`, `=` or no operator (`=`) before a version, with or without a space
  between. A version may start with `v`; its build metadata is ignored.
- Inside the range, feature-detect what is newer than its lower bound.
  `getEnvironment().contractVersion` gives the running version.

One build can run on both lines. Register through this package and pick the API by `api.version`:

```ts
import { register } from "@deck-shelves/api";
import type { DeckShelvesPublicAPI as Api4 } from "deck-shelves-api-4";

register({
  name: "my-plugin",
  apiRange: ">=4.0.0 <5.0.0 || >=5.0.0 <6.0.0",
  onMount(api) {
    const major: number = api.version;
    if (major === 4) mountOn4(api as unknown as Api4);
    else mountOn5(api);
  },
});
```

`deck-shelves-api-4` is the 4.x package under another name, for its types:
`pnpm add -D deck-shelves-api-4@npm:@deck-shelves/api@^4.1.1`. A type-only import adds nothing to
the bundle. Deck Shelves 3.4.x mounts the integration whatever the range says; naming both majors
states what the build supports.

## Equivalence table

Every member and type of 4.1.1, by what it is in 5.0.

### Unchanged

Code written against these compiles and behaves as before. Every descriptor's `version` also takes
text.

| 4.x | Notes |
| --- | --- |
| `register`, `onReady`, `onTeardown` | Each takes an optional last `{ onError }`; `register` fills in `apiRange` |
| `getApi`, `isReady`, `Unsubscribe` | |
| `DeckShelvesIntegration` | Adds `apiRange` |
| `DeckShelvesGlobal`, `EnvironmentInfo` | Add `contractVersion`; the major they report is 5 |
| `registerShelfSource`, `registerSmartShelfSource`, `registerContextAwareShelfSource`, `getRegisteredSources`, `getRegisteredSmartSources`, `getRegisteredContextAwareShelfSources`, `ExternalShelfSourceDescriptor`, `ContextAwareShelfSourceDescriptor`, `ShelfResolveContext` | |
| `SmartShelfSourceDescriptor` | `resolve` also gets the resolve context; adds `defaultWindows` |
| `getShelves`, `getSmartShelves`, `subscribeShelves`, `subscribeSmartShelves`, `refreshShelf` | Sources as `PublicShelfSource` below |
| `PublicShelf`, `PublicSmartShelf` | Add `sortReverse`; a smart shelf's `smartParams` hold numbers |
| `registerSavedFilter`, `getSavedFilters`, `getSavedSmartFilters`, `subscribeSavedFilters` | Saved filters as below |
| `registerImportType`, `getRegisteredImportTypes`, `getRegisteredImportTypesForTarget`, `registerExportHandler`, `registerImportHandler`, `getRegisteredExportHandlers`, `getRegisteredImportHandlers`, `ImportTarget`, `ExternalImportTypeDescriptor`, `ExportHandlerDescriptor`, `ImportHandlerDescriptor`, `ParsedImport` | |
| `listTriggerCatalog`, `listShelfTemplates`, `listShortcuts`, `listKeyboardShortcuts`, `PublicTriggerKind`, `PublicShelfTemplate`, `PublicShortcut`, `PublicKeyboardShortcut` | A template's `source` as `PublicShelfSource` below |
| `getFocusedCard`, `subscribeFocusedCard`, `FocusedCardInfo` | |
| `getAssetUrls`, `AssetType` | |
| `getProfiles`, `getActiveProfile`, `subscribeProfiles`, `PublicProfile` | |
| `getIntegrations`, `subscribeIntegrations`, `IntegrationInfo` | |
| `getSettingsSnapshot`, `subscribeSettingsSnapshot`, `getEnvironment` | The snapshot as `PublicSettingsSnapshot` below |
| `registerSearchProvider`, `getRegisteredSearchProviders`, `SearchProviderDescriptor`, `SearchHit` | |
| `registerSideMenuProvider`, `getRegisteredSideMenuProviders`, `SideMenuProviderDescriptor`, `SideMenuContext`, `SideMenuEntry` | |
| `registerContextProvider`, `getRegisteredContextProviders`, `registerWidgetProvider`, `getRegisteredWidgetProviders`, `registerShelfRenderer`, `getRegisteredShelfRenderers`, `ContextProviderDescriptor`, `WidgetProviderDescriptor` | Kept and listed with no effect, as before; the renderer as `ShelfRendererDescriptor` below |
| `registerStatisticsProvider`, `getRegisteredStatisticsProviders`, `registerRecommendationProvider`, `getRegisteredRecommendationProviders`, `StatisticsProviderDescriptor`, `StatisticsEntry`, `RecommendationProviderDescriptor`, `RecommendationEntry` | |
| `registerTranslations` | |

### Changed

| 4.x | 5.0 |
| --- | --- |
| `DeckShelvesPublicAPI` | `version` is `5`; the members under Removed are gone and six are new |
| `PublicFilterItem`: `{ type, params, inverted }` | `PublicFilterCondition`: `{ filter, options, negate }` |
| `PublicFilterGroup`: `{ mode: "and" \| "or", items }` | `PublicConditionGroup`: `{ match: "all" \| "any", conditions, negate }`, with any `PublicCondition` inside |
| `PublicShelfSource` | A filter source holds `condition` in place of `group`; a smart source's `smartParams` hold numbers; each source of a composite may carry its own `sort`, `sortReverse`, `limit` and `manualOrder`, and the composite a `postFilter` |
| `PublicSavedFilter` | `condition` in place of `group` |
| `PublicSavedSmartFilter` | `condition` in place of `filterGroup` |
| `ExternalSavedFilterDescriptor` | `condition`, a `PublicCondition`, in place of `filterGroup` and `group` |
| `PublicSettingsSnapshot` | Without the toggle that forced themes from another plugin |
| `ShelfRendererDescriptor` | `virtualiseAfter` is spelled `virtualizeAfter` |

### Removed

| 4.x | In 5.0 |
| --- | --- |
| `registerFilterType`, `ExternalFilterTypeDescriptor` | Fields on a data provider (`registerDataProvider`); a `FilterAlias` keeps the conditions users saved on the type |
| `getRegisteredFilterTypes` | `getRegisteredDataProviders()`: each provider with its fields and aliases, Deck Shelves' `game` provider among them |
| `registerSortOption`, `ExternalSortOptionDescriptor` | A field offered for sorts, a `SortAlias` over fields, or an order provider (`registerOrderProvider`) |
| `getRegisteredSortOptions` | `getRegisteredDataProviders()` and `getRegisteredOrderProviders()` |
| `registerMetadataProvider`, `MetadataProviderDescriptor` | `registerDataProvider`, with typed fields |
| `getRegisteredMetadataProviders` | `getRegisteredDataProviders()` |
| `PublicAppMeta` | Nothing: plugin code gets app ids, and a plugin's own app data enters as fields |
| The check for another plugin's library tabs | Nothing |

### New in 5.0

`registerDataProvider` and `getRegisteredDataProviders`, with `DataProviderDescriptor`,
`FieldDescriptor`, `DataQuery`, `DataEnvelope`, `DataCell` and `DataChange`; `registerOrderProvider`
and `getRegisteredOrderProviders`, with `OrderProviderDescriptor`; the field condition
`PublicFieldCondition` with `FieldOperators`, `FieldOperator` and `FieldType`, and the union
`PublicCondition`; `FilterAlias`, `SortAlias` and `RuleAlias`, built from the `Alias*` shapes;
`registerHistoryProvider` and `getRegisteredHistoryProviders`, with `HistoryProviderDescriptor`,
`HistoryMetric`, `PeriodQuery`, `HistoryResult` and the shapes they use; and the client's
`DeckShelvesClientError` and `DeckShelvesClientOptions`.

A 4.x statistics provider keeps working as it was. A plugin that keeps a history of its own and
wants Deck Shelves to show a period from it registers a history provider beside it: a statistics
entry has one value and no coverage, so it cannot tell a zero from a period it did not measure.

## Filter types and sort options as aliases

A plugin that rated games had this in 4.x:

```ts
// 4.x
api.registerFilterType({
  id: "my-plugin.top-rated",
  label: "Top rated",
  defaultParams: { stars: 4, days: 0 },
  evaluate(app, params) {
    const rating = ratings.get(app.appid);
    if (!rating) return false;
    const days = Number(params?.days ?? 0);
    const recent = days === 0 || rating.ratedAt > Date.now() - days * 86_400_000;
    return recent && rating.stars >= Number(params?.stars ?? 4);
  },
});

api.registerSortOption({
  id: "my-plugin.best-first",
  label: "Best rated first",
  sort: (ids) => [...ids].sort((a, b) => stars(b) - stars(a) || ratedAt(b) - ratedAt(a)),
});
```

In 5.0 it gives the ratings as fields, and the two ids become aliases on them:

```ts
import type { AliasCondition, FilterAlias, SortAlias } from "@deck-shelves/api";

const ANY_TIME: AliasCondition = { match: "all", conditions: [] };

const topRated: FilterAlias = {
  filterType: "my-plugin.top-rated",
  displayName: "Top rated",
  condition: {
    match: "all",
    conditions: [
      {
        field: "my-plugin.stars",
        operator: "greaterThanOrEqual",
        value: { option: "stars", default: 4 },
        ifUnknown: false,
      },
      {
        option: "days",
        ifMissing: ANY_TIME,
        cases: { "0": ANY_TIME },
        otherwise: {
          field: "my-plugin.ratedAt",
          operator: "greaterThan",
          value: { secondsAgo: { option: "days", times: 86_400 } },
          ifUnknown: false,
        },
      },
    ],
  },
};

const bestFirst: SortAlias = {
  sortKey: "my-plugin.best-first",
  displayName: "Best rated first",
  parts: [
    { field: "my-plugin.stars", descending: true, unknownAs: 0 },
    { field: "my-plugin.ratedAt", descending: true, unknownAs: 0 },
  ],
};

api.registerDataProvider({
  id: "my-plugin",
  displayName: "My ratings",
  fields: [
    {
      id: "my-plugin.stars",
      scope: "game",
      type: "number",
      displayName: "Stars",
      uses: ["filter", "sort"],
      dependsOnAccount: false,
    },
    {
      id: "my-plugin.ratedAt",
      scope: "game",
      type: "datetime",
      displayName: "Rated on",
      uses: ["filter", "sort"],
      dependsOnAccount: false,
    },
  ],
  aliases: [topRated, bestFirst],
  resolve: (query, signal) => ratingCells(query.entities, signal), // as in the README
});
```

Each alias's `displayName` is the name the editor shows for the type or key, as `label` was; a
text registered as `integration_<id>`, such as `integration_my-plugin.top-rated`, translates it.

Deck Shelves 3.5 reads a condition saved on the 4.x type as
`{ filter: "my-plugin.top-rated", options, negate }`: the type's `params` as `options`, `inverted`
as `negate`. The alias turns it into conditions on the fields:

- `{ option: "stars", default: 4 }` is the stored option, or 4 when it is missing or of another
  kind. `times` multiplies a number, and `map` turns stored values, as text, into the field's.
- A choice picks a condition by the option's value as text, with `ifMissing`, `ifEmpty` and
  `otherwise` for the rest; when none applies, it passes.
- `{ secondsAgo: … }` is the time that many seconds before now, for `datetime` fields.
- `ifUnknown: false` answers for a game the plugin has no value for, before the stored negation,
  which negates the whole alias. A negated condition then keeps the unrated games, as an `evaluate`
  that returned `false` did. `unknownAs` tests a stand-in value instead.

Give each option a default, or read it inside a choice that handles the missing case. A shelf whose
condition names a type no alias holds, or one its alias cannot read, shows no games and keeps its
settings as saved until an alias reads it. An alias names only its own provider's fields: Deck
Shelves refuses the whole provider when an alias names another provider's field, or claims one of
Deck Shelves' own filter types, sort keys or rule kinds, or an id another provider's alias holds.

When the 4.x `evaluate` read its params loosely, a stored option can say so: `trim` trims stored
text, `strictNumbers` reads `"30"` as text rather than a number, and `dropUnmapped` skips list
members `map` does not name. `ifUnreadable` on the alias answers for a stored condition it still
cannot read, as `evaluate` returned `true` or `false` for bad params, instead of showing no games.

A sort alias orders by its parts in turn, each ascending unless `descending`, with `unknownAs` for a
game without a value. A part can also be `{ condition, descending }`: the games it passes sort after
the others, or before them when descending. Reversing the shelf's sort reverses the whole order.
`sourceTypes` limits the parts to some kinds of source, such as `["wishlist", "store"]`; on any
other the key orders by name.
For a new sort, a field with `"sort"` in its `uses` is a sort key already; the alias only keeps a
stored key working. A sort that needs code over the whole set, not values per game, is an order
provider.

Deck Shelves' own filter types and sort keys are aliases of its `game` provider, which
`getRegisteredDataProviders()` lists. Two of them:

```ts
const playedWithinDays: FilterAlias = {
  filterType: "playedWithinDays",
  condition: {
    field: "game.lastPlayed",
    operator: "greaterThanOrEqual",
    value: { secondsAgo: { option: "days", default: 7, times: 86_400 } },
    unknownAs: 0,
  },
};

const closestToCompletion: SortAlias = {
  sortKey: "closest_to_completion",
  parts: [
    {
      condition: {
        field: "game.achievementPercent",
        operator: "lessThan",
        value: 100,
        ifUnknown: false,
      },
      descending: true,
    },
    { field: "game.achievementPercent", descending: true, unknownAs: 100 },
  ],
};
```

A game never played counts as played at time 0, so no number of days covers it. Games short of
100% come first, the closest first; the complete ones and those without progress follow as equals.

## Conditions and saved filters

A group of filter items is a condition in 5.0, and a condition can test a field:

```ts
// 4.x
api.registerSavedFilter({
  id: "my-plugin.forgotten-favorites",
  name: "Forgotten favorites",
  filterGroup: {
    mode: "and",
    items: [
      { type: "favorites" },
      { type: "playedWithinDays", inverted: true, params: { days: 365 } },
    ],
  },
});

// 5.0
api.registerSavedFilter({
  id: "my-plugin.forgotten-favorites",
  name: "Forgotten favorites",
  condition: {
    match: "all",
    conditions: [
      { filter: "favorites" },
      { filter: "playedWithinDays", options: { days: 365 }, negate: true },
      { field: "my-plugin.stars", operator: "greaterThanOrEqual", value: 4 },
    ],
  },
});
```

`FieldOperators` lists the operators of each field type and the value each takes.

## Lifecycle

- One name stands at a time: a second object registered under a name already registered is
  refused, so a plugin that reloads calls its `off()` first.
- When `onMount` throws or rejects, what it registered is released.
- Deck Shelves 3.5 keeps a registration across its own restarts and calls `onMount` each time it
  starts; there is no need to register again after `onTeardown`.
- The client still isolates the errors it catches; pass `onError` to hear them (see Errors in the
  [README](https://github.com/shelveslabs/deck-shelves-api#errors)).

## What 4.x did that 5.0 does not cover

- **Code per game.** `evaluate` and `sort` ran for each game, with Deck Shelves' app data. In 5.0
  no plugin code runs per game, plugins get no app data, and an alias names only its own fields. A
  filter type becomes an alias only when its answer is a condition on values the plugin gives per
  game, read from its options through defaults, tables, factors and choices. One that mixed Deck
  Shelves' app data with the plugin's has to give that data as fields of its own.
- **A filter type that draws its own editor.** `defaultParams`, `invertible` and `renderEditor`
  went with it. Deck Shelves offers a plugin's alias under its `displayName`, or its id without
  one. On contract 5.0 it has no options there, so a condition added in the editor reads the
  default the alias gives each option; from 5.1 on, the alias may declare its `options`. New
  conditions belong on fields, which have a display name and may bring `renderEditor`.
- **Untyped metadata.** A field's value is a flag, a number, text or a list of texts.
- **Two reads about other plugins:** the check for a library tab plugin and the theme toggle of the
  settings snapshot have no replacement.

## After 5.0

Contracts 5.1 and 5.2 only add to 5.0, and no release of Deck Shelves runs them yet.
[The API from 5.0 to 5.2](/packages/api-5-1-and-5-2/) has what they add and how one plugin works on
all three.
