---
nav: Reference
description: Spec chapters, schemas, capabilities and packages, each with an honest status.
---

# Reference

Status labels on this page:

- [[status:available]]: ready to use.
- [[status:draft]]: written and usable, and may still change.

## The spec

SHPS, the ShelvesHub Plugin Spec, is [[status:draft]] (v0). The spec text is licensed CC-BY-4.0; its schemas, examples and scripts are MIT.

| Chapter | Topic |
|---|---|
| [00](https://shelveslabs.github.io/shps/spec/00-no-store-policy.md) | "Sources, not Store" policy |
| [01](https://shelveslabs.github.io/shps/spec/01-sources-and-catalogs.md) | Sources and the catalog format |
| [02](https://shelveslabs.github.io/shps/spec/02-compatibility-levels.md) | Compatibility levels and badges |
| [03](https://shelveslabs.github.io/shps/spec/03-privileged-mode.md) | Optional privileged mode |
| [04](https://shelveslabs.github.io/shps/spec/04-format-extensions.md) | Format extensions |
| [05](https://shelveslabs.github.io/shps/spec/05-manifest.md) | The package manifest (`shps.json`) |
| [06](https://shelveslabs.github.io/shps/spec/06-lifecycle.md) | Lifecycle, teardown and the performance budget |
| [07](https://shelveslabs.github.io/shps/spec/07-capabilities.md) | Capabilities and surfaces |
| [08](https://shelveslabs.github.io/shps/spec/08-platform-filtering.md) | Platform filtering |
| [09](https://shelveslabs.github.io/shps/spec/09-backend-protocol.md) | The protocol between a host and a plugin backend |

## Schemas

JSON Schema, draft 2020-12. Keep a copy in your project instead of fetching them at runtime.

- [shps-manifest.v0.schema.json](https://shelveslabs.github.io/shps/schemas/shps-manifest.v0.schema.json)
- [shps-manifest-authoring.v0.schema.json](https://shelveslabs.github.io/shps/schemas/shps-manifest-authoring.v0.schema.json), what an author's `shps.json` follows
- [shps-catalog.v0.schema.json](https://shelveslabs.github.io/shps/schemas/shps-catalog.v0.schema.json)
- the registries of capabilities, surfaces, platforms and categories, in [schemas/registries/](https://shelveslabs.github.io/shps/schemas/registries/)

## Capabilities

Most capabilities add one member to your `PluginHost`, present only while the host reports the capability as `available` or `experimental`; the ones marked "none" have no member of their own. The status is what the reference host is expected to advertise; a host reports its own map in the handshake ([spec chapter 07](https://shelveslabs.github.io/shps/spec/07-capabilities.md)). The package's lookups are `capabilityStatus`, `hasCapability` and `capabilityReason`, all taking `host.handshake()`; the reasons and the change event are in [Concepts](concepts.md#why-a-capability-is-unavailable).

| Capability | Member | What you get | Status |
|---|---|---|---|
| `ui.qam` | `qam` | your panel in the Quick Access menu: inside the ShelvesHub tab, or in a tab of its own when the user pins one; where it is and whether it is shown, with a change event, and revealing it on the user's input | available |
| `ui.sidecar` | `sidecar` | up to four tabs of your own in the column the host opens beside the Quick Access menu, on the user's input in your panel | experimental |
| `ui.mainmenu` | `mainMenu` | entries in Steam's main menu that open your page or run a callback | experimental |
| `ui.appmenu` | `appMenu` | entries in a game's context menu, one block per plugin | experimental |
| `ui.home.recents` | `homeRecents` | the games and title of the Home's recent games row, for the holder of `surface.home.recents` | experimental |
| `ui.home.sections` | `homeSections` | sections of your own on the Home, at an anchor | experimental |
| `ui.home.native` | `homeNative` | hiding the Home's recent games row or tabs, for the holder of the block's slot | experimental |
| `ui.overlay` | `overlays` | inert cards in the column next to the Quick Access menu | experimental |
| `ui.overlay.screen` | `screenOverlay` | one interactive overlay over the whole Home, for the holder of `surface.overlay.screen` | experimental |
| `ui.library.tabs` | `libraryTabs` | tabs of your own in the Library's tab strip; hiding the client's tabs needs `surface.library.tabs` | experimental |
| `ui.appdetails.primary` | `appDetails` | the state and action of the main button on the page of a shortcut you hold | experimental |
| `ui.internals` | none | utilities that locate Steam client modules and patch rendered output | unavailable |
| `routes.register` | `routes.register`, `routes.open`, `routes.back` | full-page routes of your own, opened from your panel (closing the Quick Access menu) and left with back | experimental |
| `routes.wrap` | `routes.wrap` | wraps on Steam's routes, each taking the page and returning the page to draw, applied in plugin priority order | available |
| `storage.local` | `storage` | key-value storage in your own namespace | available |
| `settings.declared` | `settings` | your declared settings: read, follow and write | available |
| `backend.rpc` | `rpc` | calls to your own backend process, limited to `backend.methods` | available |
| `backend.events` | `events` | events from your own backend, in order | available |
| `cdp.inject` | none | script or CSS in Steam's other browser contexts, through the host's single connection | unavailable |
| `backend.writes` | none | your backend may write the files outside its own folders that `backend.writes[]` lists, each with its purpose | available |
| `network.listen` | none | your backend may listen on a loopback port | available |
| `process.spawn` | none | your backend may start the executables listed in `binaries[]` | available |
| `process.external` | `processes` | finding the programs the user installed and starting one with an argument list | experimental |
| `library.read` | `library` | collections, library tabs, app metadata, app art and navigation to an app | available |
| `library.shortcuts` | `shortcuts` | your own shortcuts to apps from outside the store: list, find, create, adopt, update, remove and set art | experimental |
| `app.events` | `app` | game start and stop, suspend and resume, idle and active, the apps running now, and the client's UI mode (`gamepad` or `desktop`) with its changes | available |
| `device.battery` | `battery` | the battery's level and whether it charges, with a change event | experimental |
| `files.user` | `files` | saving and opening a text, and downloading, at a place the user picks in the host's picker; copying a text to the clipboard; only when your manifest requests it | experimental |
| `hub.open` | `hub` | opening the ShelvesHub tab, or its page on your plugin | available on hosts with a management tab |
| `account.active` | `account` | an opaque id of your own for the signed-in account, and its changes; only when your manifest requests it | available on hosts that read the signed-in account |
| `notifications.toast` | `notifications` | native Steam toasts | experimental |
| `locale` | `locale` | the client's language and its changes; reported by the host, never requested | reported |
| `ui.density` | `density` | how tightly the host draws, `native` or `compact`, with `current()` and `onChange`; reported by the host, never requested | reported, where the user chooses the density |
| `formats.provider` | none | registers the package-format port and the frontend bridge; granted only to a provider the user allowed | available on hosts that implement format extensions |
| `lifecycle.teardown` | none | the host calls your teardown exactly once on unload | available |
| `ui.qam.native` | none | your panel is a native tab of its own on the Quick Access menu rail; refines `ui.qam` | reported |
| `updates.self` | none | the host can install a plugin update in place; host-internal, informative | reported |
| `input.pointer` | none | pointer (mouse or touch) input is available | reported |
| `device.xr` | none | the device is an XR headset | reported |

## Packages and repositories

| Package | What it is | Status |
|---|---|---|
| `@shelveshub/host` | The host contract 2.0: the HostApi types, `forPlugin` and `bootPlugin`, and the reference rules hosts share (surface arbitration, Home sections, settings checks) | [[status:draft]] |
| `@shelveshub/plugin-sdk` | The `shps` CLI: `init`, `dev`, `validate`, `pack`, `sums verify`, `sums update`, `catalog entry`, `catalog add-release`, `sign`, `verify`, `notices` | [[status:draft]] |
| [plugin-template](https://github.com/shelveslabs/plugin-template) | Minimal native plugin template: `shps.json`, `package.json`, `src/index.tsx` with one panel | [[status:draft]] |
| `@shelveshub/dev-host` | The simulator (`shps-dev`): a multi-plugin ShelvesHub in the browser, with the Steam surfaces and devtools | [[status:draft]] |
| [examples](https://github.com/shelveslabs/examples) | The [full example](https://github.com/shelveslabs/examples/tree/main/plugins/full-plugin) (`@shelveslabs/ui`, three settings levels, Python backend, tests, conformance, third-party notices), one small plugin per surface, example catalogs and an example format extension | [[status:draft]] |
| `@shelveslabs/ui` | Optional family UI: tokens, scoped CSS, React components (declared settings included), vanilla helpers | [[status:draft]] |
| `@shelveshub/conformance` | Conformance kit: fixtures, lifecycle, leak, neutrality and performance suites, result format. [Run it against a host](conformance.md) | [[status:draft]] |
| [Shelves Labs catalog](https://shelveslabs.github.io/catalog/) | The factory source: family plugins only, generated from releases and signed | [[status:draft]] |

Source code: [github.com/shelveslabs](https://github.com/shelveslabs). Each repository's LICENSE file is authoritative: the code is MIT, the plugin template and the examples MIT-0 and the SHPS spec text CC-BY-4.0.

## Contract versions at a glance

| Contract | Package | Plugin `host.apiRange` |
|---|---|---|
| 2.0.0 | `@shelveshub/host` 2.x | `">=2.0.0 <3.0.0"` |
| `2.0.0-rc.N` | release candidates of `@shelveshub/host` | `">=2.0.0-0 <3.0.0"`, to opt in |

## Names used on this site

| Term | Meaning |
|---|---|
| host | the program that injects plugins into Steam (ShelvesHub) |
| HostApi | the typed contract between a plugin and its host |
| `PluginHost` | the per-plugin view of the HostApi, from `forPlugin(id)` |
| surface, slot | an area of the Steam UI with at most one holder at a time, such as `surface.home.recents` |
| plugin priority | the order between plugins for a slot: the user's choice, else install order |
| source | a catalog URL the user added |
| catalog | a static JSON file listing plugins and pointing to their packages |
| package | a `.shps.zip` with `shps.json` at its root |
| factory source | the Shelves Labs catalog, preconfigured and removable |
