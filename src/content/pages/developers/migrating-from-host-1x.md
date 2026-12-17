---
nav: Migrating from host 1.x
description: Move a plugin from @deck-shelves/host 1.x to @shelveshub/host 2.0, with the map from each 1.x name to its 2.0 counterpart.
---

# Migrating from @deck-shelves/host 1.x

Each name of `@deck-shelves/host` 1.x and its counterpart in `@shelveshub/host` 2.0. A 2.0 plugin registers with `bootPlugin(pluginId, boot)` and gets its own `PluginHost`; [Registering with the host](/developers/new-plugin/registering/) covers the entry point and the install.

```ts
import { bootPlugin } from "@shelveshub/host";

bootPlugin("io.github.me.my-plugin", (host) => {
  const removePanel = host.qam?.registerPanel({ id: "my-plugin", title: "My Plugin", content: Panel });
  return () => removePanel?.();
});
```

## Registration and lifecycle

| 1.x | 2.0 |
|---|---|
| `window.__SHELVES_HOST__`, a `HostApi` with every member | `bootPlugin(pluginId, boot)`; the global holds `{ version, handshake(), forPlugin(pluginId) }` |
| `lifecycle.register` | none; name and version come from `shps.json` |
| `lifecycle.onMount(cb)` | the `boot` callback, which runs at mount |
| `lifecycle.onUnmount(cb)` | the function `boot` returns, run once; `lifecycle.onUnmount` also works |
| `lifecycle`, `rpc`, `routes`, `notifications`, `qam`, `mainMenu`, `updates`, `React`, `ReactDOM`, `jsx` | the same names on `PluginHost`, bound to your id |
| `ui` | `ui`, partial and grouped in families (`focus`, `dialogs`, `choice`, `controls`, `page`, `feedback`) under the contract's own names; check a family and a component before use |
| the client's navigation helpers in `ui` | `routes.open(path)` and `routes.back()`, for the pages you registered |
| `window.__SHELVES_QAM__`, `__SHELVES_QAM_PENDING__` | none; `host.qam` |

## Library data

`platform` maps to the optional `library` member (capability `library.read`). A query is one `LibraryQuery` object and the source is the host's `LibrarySource`.

| 1.x | 2.0 |
|---|---|
| `platform` | `library` |
| `resolveShelfAppIds(source, limit, sort, shelfId, sortReverse, options)` | `resolveAppIds({ source, filter, sort, limit, cacheKey })` |
| `ShelfSource` (defined by the plugin) | `LibrarySource`: `all`, `installed`, `recent`, `collection`, `tab` or `apps` |
| `sort` and `sortReverse` | `sort: { key, reverse }`, or an array of them (the first key wins); keys are `name`, `lastPlayed`, `playtime`, `added`, `released`, `size`, `metacritic` or one the host adds |
| `options.hiddenAppIds`, `options.dedupeByName` | `filter.excludeAppIds`, `filter.dedupeByName` |
| `shelfId` | `cacheKey` |
| `navigateToShelfSource(source, title)` | `navigateToSource(source, title)` |
| `PlatformCollection`, `PlatformTab`, `PlatformAppMeta` | `LibraryCollection`, `LibraryTab`, `AppMeta` |
| `getOSVersion()` | `handshake().device?.osVersion` |
| `checkCompatibility()` | none |
| `listCollections`, `listLibraryTabs`, `getAppName`, `getAppMeta`, `getAppMetaBatch`, `navigateToApp` | the same names |
| none | `getAppArt` |

## Handshake and capabilities

`handshake()` carries capabilities as statuses (`available`, `unavailable` or `experimental`). `hasCapability(handshake, id)` reads them and counts an experimental one only with `{ allowExperimental: true }`.

| 1.x flag | 2.0 capability |
|---|---|
| `teardown` | `lifecycle.teardown` |
| `nativeQam` | `ui.qam.native` |
| `selfUpdate` | `updates.self` |
| `pointerInput` | `input.pointer` |
| `xr` | `device.xr` |
| `coexist`, `coopBundle`, and `handshake().bundleVersion` | none |

## Ownership

| 1.x | 2.0 |
|---|---|
| `__SHELVES_FORCE_OWNER__`, `__DECK_SHELVES_OWNER__`, `__DECK_SHELVES_OWNER_META__` and their readers | `host.ownership.claim(pluginId, version)` and `host.ownership.of(pluginId)`, with one `OwnerRecord { pluginId, host, version, at }` per plugin |
| `COOP_*`, `offeredBundle`, `shouldDeferToHost` | none |

## Manifest

A 2.0 plugin ships an `shps.json` and declares the contract it needs in `host.apiRange`: `">=2.0.0 <3.0.0"`, or `">=2.0.0-0 <3.0.0"` to test against a draft host. [Start a new plugin](/developers/new-plugin/) shows the short manifest the SDK completes.

## New in 2.0

`logger`, `storage`, declared `settings`, `surfaces` and `overlays`, backend `events`, `app` lifecycle events, the client `locale`, the active `account`, the Quick Access tab state, `sidecar`, `appMenu`, `homeRecents`, `homeSections`, `homeNative`, `screenOverlay`, `hub.open`, `satisfiesContract` and the `SHPS_PLUGIN_*` variables for backends. The [reference](/developers/reference/#capabilities) lists each capability with its member.
