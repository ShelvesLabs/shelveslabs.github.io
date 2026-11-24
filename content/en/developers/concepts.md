---
description: Host, HostApi contract versions, the SHPS manifest, capabilities and their status, surfaces and plugin priority, declared settings, languages, compatibility levels, lifecycle and the performance budget.
---

# Concepts

The words used across these guides, and the rules behind them. The [SHPS spec](https://shelveslabs.github.io/shps/) is the normative text; this page is the short version.

## Host

A **host** loads plugins into the Steam gaming UI and gives them a runtime API. ShelvesHub is the reference host: a small per-user service that injects plugin bundles into Steam and supervises their backends. It runs as the user, never as root.

The host adds things **around** a plugin (its row in the hub's tab, which the user can pin as a tab of its own, a management panel, logs, updates through sources). Inside the plugin's own panel it adds one thing, and only by default: a section with the plugin's [declared settings](#declared-settings) at the end.

## The HostApi contract

Plugins talk to the host through one typed contract, the **HostApi**, defined in the npm package `@shelveshub/host`. Contract 2.0 gives each plugin its own `PluginHost` view (`forPlugin(pluginId)`), with negotiated capabilities, per-plugin ownership and `LibraryApi`. It is in draft.

### Contract version and `apiRange` {#contract-version-and-apirange}

A manifest declares the contract it works with in `host.apiRange`. The range is compared with the **contract version** the host reports in its handshake (`HOST_API_VERSION`), **never** with the npm version of the package: a package release can change the npm version without changing the contract.

A plugin that registers with `bootPlugin` declares `">=2.0.0 <3.0.0"`, the default that `shps pack` fills in. A range is comparators over full versions, such as `">=2.0.0 <3.0.0"`: `^`, `~`, hyphen ranges and wildcards are an error in `shps validate` and `shps pack`.

A host never activates a plugin whose range excludes its contract version; the plugin shows as "Requires a newer host". A pre-release contract (`2.0.0-rc.N`) does not satisfy a normal range: testing against one is opt-in (`">=2.0.0-0 <3.0.0"`, or a host in developer mode).

## The SHPS manifest

Every package carries a `shps.json` at its root. It is the **authority** about the plugin: if a catalog says something different, the hub refuses the install.

```json
{
  "shpsVersion": "0.1",
  "id": "io.github.me.hello",
  "name": "Hello",
  "version": "1.0.0",
  "compat": "native",
  "license": "MIT",
  "entrypoints": { "frontend": "dist/index.js" },
  "host": { "apiRange": ">=2.0.0 <3.0.0" },
  "platforms": ["any"],
  "capabilities": { "ui.qam": "required" },
  "privileges": "user"
}
```

- `id` is reverse DNS and never changes. Ownership, storage and logs are keyed by it.
- `platforms` uses `linux-x86_64`, `linux-aarch64`, `windows-x86_64`, `windows-aarch64`, `macos-universal`, `macos-x86_64`, `macos-aarch64` or `any`. See [Platforms](new-plugin/platforms.md).
- `privileges` is `user` (the normal case) or `system`, which needs the optional privileged mode ([spec chapter 03](https://shelveslabs.github.io/shps/spec/03-privileged-mode.md)); a host without it never runs a `system` plugin.
- `locales` lists the languages you ship texts for. The description, setting labels and other texts in the manifest are a plain string or a map from language to string ([Languages](new-plugin/languages.md)).
- A field of your own starts with `x-` (for example `x-build-date`); hosts and tools ignore it. Any other field the standard does not define is an error, so a misspelled field never passes unnoticed.

You do not have to write all of this. An authoring `shps.json` can hold only `id`, `name` and `entrypoints.frontend`; `shps pack` fills the defaults, infers the capabilities from your code, asks you to confirm, and writes the complete manifest into the package. See [Project layout](new-plugin/project-layout.md#the-short-manifest).

Every field is described in [spec chapter 05](https://shelveslabs.github.io/shps/spec/05-manifest.md).

## Capabilities

A **capability** is a named host feature. The plugin declares what it uses; the host advertises what it offers in the handshake, each as `available`, `unavailable` or `experimental`. What the reference host is expected to advertise:

| Group | Available | Experimental | Unavailable |
|---|---|---|---|
| UI | `ui.qam` | `ui.sidecar`, `ui.mainmenu`, `ui.appmenu`, `ui.home.recents`, `ui.home.sections`, `ui.home.native`, `ui.overlay`, `ui.overlay.screen`, `ui.library.tabs`, `ui.appdetails.primary` | `ui.internals` |
| Routes | `routes.wrap` | `routes.register` | |
| Storage and settings | `storage.local`, `settings.declared` | | |
| Backend | `backend.rpc`, `backend.events` | | |
| Host services | `network.listen`, `process.spawn`, `library.read`, `app.events`, `hub.open` (hosts with a management tab), `account.active` (hosts that read the signed-in account) | `notifications.toast`, `library.shortcuts`, `process.external`, `device.battery`, `files.user` | `cdp.inject` |

Most capabilities add one optional member to your `PluginHost` (`host.mainMenu`, `host.homeSections`, `host.locale`…); the [reference](reference.md#capabilities) lists them. A host may change a status during a session, for example turning a capability that keeps failing into `unavailable`.

- `required`: the plugin is not injected when the capability is unavailable; its panel says "Requires …". A required capability that is `experimental` injects the plugin with a "uses experimental features" notice.
- `optional`: the plugin runs either way and must feature-detect before use (`host.mainMenu?.registerEntry(…)`).
- A name the host does not know counts as `unavailable`: required blocks activation, optional does not. A plugin can use it to ship an integration before the host has a capability for it ([Own integrations](new-plugin/own-integrations.md)).
- `experimental`: it works, with no stability promise across host or Steam versions, and may go away in a minor release. A failure inside it ends only your use of it (your entries, your section, your page) and goes to your logs; your plugin keeps running and other plugins are untouched. Prefer declaring these `optional`.
- A declared capability is **not a sandbox**. Frontend code runs in the Steam context and backend code runs as the user.

### Why a capability is unavailable

An `unavailable` capability comes with one reason in `handshake().reasons`. Read it with `capabilityReason(host.handshake(), id)`: it answers `undefined` while the capability is `available` or `experimental`, `unsupported` for a name or a reason it does not know, and `pending` before the host's first report. A reason says why and whether to wait; it never makes the capability usable.

| Reason | Meaning | What to do |
|---|---|---|
| `unsupported` | This device or Steam version does not offer it | Hide the feature; nothing will change |
| `not-found` | The host could not find in the running Steam what it needs | Hide the feature; it may return after a Steam update |
| `conflict` | Another program or plugin holds what it needs | Tell the user what is blocking it; hide the feature until it returns |
| `turned-off` | The user or the host's configuration keeps it off | Tell the user it is off; do not work around it |
| `paused` | The host stopped offering it after repeated failures, until the user tries it again | Tell the user it is paused; wait |
| `failed` | It failed while in use and stays off for the rest of the host's run or your activation | Hide the feature; nothing will change until the next activation |
| `pending` | The host has not finished finding out | Wait; do not show an error yet |

### Required and optional

Declare a capability `required` when the plugin is useless without it. The host checks it before injection: while it is `unavailable`, the plugin is not injected and its panel says "Requires <capability>".

Declare it `optional`, and check it at run time, when the plugin has something useful to do without it. The member is present only while the capability is `available` or `experimental`, and `hasCapability(host.handshake(), id, { allowExperimental: true })` tells you which.

### Changes during a session

The handshake gives the current values on every read, and `host.onCapabilitiesChange(listener)` tells you when they change. It returns a function that removes the listener; the host removes it at teardown.

- A call carries one `{ id, status, reason? }` for each id whose status or reason differs from what that listener last heard, with `reason` only while `unavailable`. Values you could read when you subscribed are not reported.
- A listener is called at most once a second, never during a render. A change undone before the call is never reported.
- You hear only changes to your own map.

This example shows a main menu entry only while `ui.mainmenu`, declared `optional`, is usable:

```ts
import { bootPlugin, hasCapability } from "@shelveshub/host";

bootPlugin("io.github.me.hello", (host) => {
  let removeEntry: (() => void) | undefined;

  const sync = () => {
    const usable = hasCapability(host.handshake(), "ui.mainmenu", { allowExperimental: true });
    if (usable && !removeEntry && host.mainMenu) {
      removeEntry = host.mainMenu.registerEntry({
        id: "hello",
        title: "Hello",
        icon: "<svg viewBox='0 0 8 8'><circle cx='4' cy='4' r='3'/></svg>",
        onSelect: () => console.log("hello"),
      });
    } else if (!usable && removeEntry) {
      removeEntry();
      removeEntry = undefined;
    }
  };

  sync();
  const off = host.onCapabilitiesChange((changes) => {
    if (changes.some((change) => change.id === "ui.mainmenu")) sync();
  });

  return () => {
    off();
    removeEntry?.();
  };
});
```

Some ids are facts the host reports and a manifest never requests: `locale` (the client's language), `lifecycle.teardown` and `updates.self`. `ui.qam.native`, `input.pointer` and `device.xr` may be requested, as `optional` only.

`account.active` is requested like any capability, and the install screen lists it. It gives the plugin an opaque id for the signed-in Steam account (32 hexadecimal characters, different for every plugin, stable on the device across restarts) and a change event, nothing else; the id is `null` while no account is known.

## Surfaces

A **surface** is an area of the Steam UI that two plugins could both want: `surface.home.recents`, `surface.home.tabs`, `surface.home.cards`, `surface.home.hero`, `surface.app.page`, `surface.overlay.qam-left`, `surface.overlay.screen`, `surface.library.tabs` and `surface.launch.curtain`. Plugins declare every surface they occupy in `surfaces`, and claim one at runtime with `host.surfaces.claim(slot)`. Declaring is not a permission: the host arbitrates.

- **One holder per slot.** Nothing on a slot is shared. The install screen shows conflicts with plugins already installed.
- **Priority.** Between plugins, the order is the user's choice for that slot when there is one, else install order: the plugin installed first comes first, whatever its source.
- **Preemption.** A claim from a plugin that ranks above the holder takes the slot at once: the former holder's content is removed and its grant ends. A claim that does not rank above is denied with `taken`, naming the holder.
- **Waiting.** A denied or displaced plugin waits only while it subscribes to the slot (`host.surfaces.subscribe`); when it hears its own id, or that the slot has no holder, it claims again to get its grant.
- **The column next to the Quick Access menu.** `surface.overlay.qam-left` is the one slot that takes a claim mode, and every other slot is held whole. `block` (the default) stacks each plugin's block beside the menu in priority order, each as tall as its content up to its `maxHeight`. `exclusive` gives the whole free area to the highest-priority plugin that asked for it, while the blocks wait. The host hides the column while a sidecar is open.
- **The sidecar is no slot.** The screen edge on the other side of the menu belongs to the sidecar. With `ui.sidecar` (experimental), a plugin registers up to four tabs, which the user opens from its panel: an action in the panel less than a second before, or right on the D-pad from the panel's edge. One sidecar is open at a time, the host chooses its width, and nothing is claimed there.
- **Side by side without a slot.** Plugins that add content to the same place do it through Home sections (at an anchor) and route wraps, both applied in plugin priority order; on a patched route, the highest-priority plugin's patch is the outermost.

How to use each one: [Steam surfaces](new-plugin/surfaces.md).

## Declared settings

Settings declared in `shps.json` have **one store** per plugin. The host draws them in its own settings view and, by default (`settings.panel: "host"`), at the end of the plugin's Quick Access panel, so both places show the same values.

A plugin reads them with `host.settings.get()`, follows them with `subscribe`, and writes one with `host.settings.set(key, value)`, which the host checks against the field's type and options. To place the fields inside its own layout, a plugin sets `settings.panel` to `plugin` and draws every field itself. See [UI and settings](new-plugin/ui-and-settings.md#declared-settings).

## Languages

The host reports the client's interface language as the `locale` capability: a BCP 47 tag such as `en-US` or `pt-BR`, with a change event. Each plugin ships and applies its own texts; the host never loads them. Where the host cannot read the language, `locale` is `unavailable` and plugins show English. See [Languages](new-plugin/languages.md).

## Compatibility levels

| Level | `compat` | What it is |
|---|---|---|
| Native | `native` | Written for the HostApi and SHPS. Every guide on this site is about native plugins. |
| Extension | `extension` | A package in another plugin format, run through an installed format extension ([spec chapter 04](https://shelveslabs.github.io/shps/spec/04-format-extensions.md)). The extension generates the package's manifest locally at install time; the host validates it and marks what was inferred. |

Details in [spec chapter 02](https://shelveslabs.github.io/shps/spec/02-compatibility-levels.md) and [spec chapter 04](https://shelveslabs.github.io/shps/spec/04-format-extensions.md).

### Badges

Every level can show one badge. Badges are **reproducible technical results, not curation**: they are not a recommendation or a quality rating.

| Badge | Criterion |
|---|---|
| [[badge:verified]] | Passed the conformance harness (install, activate, clean teardown, hot-swap, performance budget, surfaces) for **that package hash** on that OS and architecture. |
| [[badge:community]] | No full harness run, but at least 3 distinct public structured usage reports, each from a different device. It only marks the plugin: it never decides whether the plugin can be installed or run. |
| [[badge:unverified]] | Neither of the above. |

## Lifecycle

```text
discovered ──► owned ──► injecting ──► active ──► teardown ──► detached
```

- **Own:** the host claims the plugin `id` for this Steam session. Two copies of the same plugin never run together.
- **Inject:** required capabilities are checked, the backend starts in its own process when `backend.start` says (for its first call by default, at activation on request), and the bundle registers through its `PluginHost`.
- **Teardown:** runs on disable, uninstall, hot-swap (update) and hub stop, **exactly once** per activation. Then the host removes route wraps, routes, overlay cards, Home sections, hidden Home blocks (they show again), the screen overlay, sidecar tabs, panels and tabs, main menu entries, surface grants, subscriptions, and timers created through host helpers; it stops the backend and releases ownership. What you left on the Home or beside the menu is reported as a leak.
- **Failure isolation:** an exception in your render, route wrap, listener or teardown closes only your plugin, and its panel shows the error with "Copy diagnostics".

## Performance budget

The host measures each plugin and quarantines one that keeps exceeding the limits. The numbers are provisional until they are calibrated with the conformance harness.

| Metric | Warn | Fail |
|---|---|---|
| Wakeups per minute, game running | more than 2 | more than 6 |
| Wakeups per minute, idle | more than 60 | more than 240 |
| Long tasks in the first 10 s after injection | more than 500 ms | more than 1.5 s |
| Backend memory | more than 150 MB | more than 300 MB |

With a game in the foreground, do no work at all: mark your state dirty and refresh once your surface is visible again. Details in [spec chapter 06](https://shelveslabs.github.io/shps/spec/06-lifecycle.md).
