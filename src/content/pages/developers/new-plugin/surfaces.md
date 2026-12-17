---
nav: Steam surfaces
description: Add a main menu entry and a page, cards beside the Quick Access menu, Home sections, hidden Home blocks, a screen overlay, route wraps and game menu entries.
---

# Steam surfaces

Besides its Quick Access panel, a plugin can place content in other parts of Steam. Each part is a capability, and most are `experimental` ([Concepts](/developers/concepts/#capabilities)): declare them `optional`, check the member before use, and keep working without it. The host removes everything below at teardown and reports what you left as a leak.

The [examples](https://github.com/shelveslabs/examples/tree/main/plugins) repository has a small plugin for most surfaces, ready to run in the simulator; see [Testing](/developers/new-plugin/testing/#the-simulator). The simulator lets you claim `surface.overlay.qam-left`, `surface.home.recents`, `surface.home.tabs`, `surface.overlay.screen` and `surface.library.tabs`; any other slot comes back `unavailable`.

## Claim a slot

Some places have one holder at a time: the Home's recent games row and tabs, the column beside the Quick Access menu, the screen overlay. List the slot in `surfaces` in `shps.json`, then claim it:

```ts
const grant = host.surfaces.claim("surface.home.recents");
if (grant.status === "granted") {
  // draw; grant.release() when you are done
} else {
  // grant.reason: "not-declared", "taken" (grant.holder says who) or "unavailable"
}
```

- **Priority** is the user's choice for that slot, else install order (the plugin installed first comes first). A plugin that ranks above the holder takes the slot at once, and the former holder's content is removed.
- **To wait** for a slot, subscribe. Claim again when you hear your own id or `null`; stop drawing when you hear another id. A plugin without a subscription does not wait.

```ts
const off = host.surfaces.subscribe("surface.home.recents", (holder) => {
  if (holder === null || holder === host.plugin.id) tryClaim();
  else stopDrawing();
});
```

## Add a main menu entry and a page {#main-menu}

```tsx
const page = host.routes.register("/my-plugin", () => <MyPage />);
const off = host.mainMenu?.registerEntry({ id: "open", title: "My Plugin", icon: ICON_SVG, route: "/my-plugin" });
// teardown: off?.(); page.dispose();
```

- Capabilities `ui.mainmenu` and `routes.register`, both experimental. Declare each path in `shps.json`, next to the capability:

  ```jsonc
  "routes": {
    "register": [{ "path": "/my-plugin" }]
  }
  ```

  The path in `routes.register()` must be one of these entries. Paths are literal, and start with a segment derived from your plugin id or name.
- An entry opens a registered route (`route`) or runs a callback (`onSelect`). The host adds nothing to the menu while no plugin has an entry, and limits the entries and routes of each plugin; a refused route is logged.
- From your panel, `host.routes.open("/my-plugin")` closes the Quick Access menu and shows the page; it refuses a path you did not register. `host.routes.back()` returns to the page before it.

## Show cards beside the Quick Access menu {#qam-column}

```tsx
const grant = host.surfaces.claim("surface.overlay.qam-left", { mode: "block", maxHeight: 420 });
if (grant.status === "granted" && host.overlays) {
  const off = host.overlays.register("surface.overlay.qam-left", {
    id: "summary",
    title: "SUMMARY",
    content: () => <Summary />,
  });
}
```

- **`block`** (the default): your block in a column next to the menu, stacked with other plugins' blocks in priority order, as tall as its content up to `maxHeight`. A block that does not fit is left out and logged.
- **`exclusive`**: the whole free area left of the menu, for the highest-priority plugin that asks for it; the blocks wait meanwhile. Align your own content in the area. To change mode, release and claim again.
- Cards are inert (no focus, no pointer) and show only while the Quick Access menu is open; the host hides them while a sidecar is open, a plugin's or its own. Capability `ui.overlay` (experimental).
- In the simulator, blocks stack in a 320 px column against the menu, 12 px apart. Reorder who holds the slot in **Screen areas** in the ShelvesHub tab, or with "Give to" in the devtools.

## Add a section to the Home {#home-sections}

```tsx
const shelf = host.homeSections?.add({
  id: "shelf",
  anchor: "after-recents",
  content: () => <Shelf />,
  ready: false,
  focus: (index) => focusItem(index),
});
// once the data is in: shelf?.markReady(); later: shelf?.update(…), shelf?.remove()
```

- Anchors: `top`, `before-recents`, `after-recents` and `end`. No slot is needed: at each anchor the host places every plugin's sections in priority order, inside the Home's gamepad navigation.
- `ready: false` keeps the section off the Home until `markReady()`, so it appears with its content. At most 8 live sections per plugin; adding an id you already use replaces that section in place.
- A section that throws ends alone (`onStatus` hears `failed`); your plugin keeps running. Capability `ui.home.sections` (experimental).

## Hide a Home block {#home-native}

```ts
const grant = host.surfaces.claim("surface.home.recents");
if (grant.status === "granted" && host.homeNative) {
  const hide = host.homeNative.hide("recents", { replacedBy: "shelf" });
  // hide.dispose() shows the block again
}
```

- Blocks: `recents` (slot `surface.home.recents`) and `tabs` (`surface.home.tabs`), which holds the news the first tab shows. Declare the slot and hold it.
- **Reveal gate.** With `replacedBy`, the block is hidden only while that section of yours is on the Home and ready, so the Home always shows the block or its replacement.
- The block shows again on `dispose()`, when you lose or release the slot, on a failure the host detects, and at teardown. Capability `ui.home.native` (experimental).

## Open a screen overlay {#screen-overlay}

```tsx
const grant = host.surfaces.claim("surface.overlay.screen");
if (grant.status === "granted" && host.screenOverlay) {
  const overlay = host.screenOverlay.open({
    content: () => <Search onPick={(appId) => overlay.close({ focus: { kind: "app", appId } })} />,
    onClose: () => grant.release(),
  });
}
```

- One interactive layer over the whole Home, for a search, a side navigation or an idle screen. It opens only while the Home is in front, never over a game in front.
- It holds gamepad focus while open. B that your content does not handle closes it; with `dismissOnInput: true` any input does (an idle screen).
- **Focus return.** On close, focus goes back to the Home on the target you name: a game's tile (`{ kind: "app", appId }`) or one of your sections (`{ kind: "section", sectionId, index }`, through its `focus` callback); otherwise where it was.
- `onClose(reason)` runs once per close: `closed`, `back`, `input`, `taken`, `left`, `failed` or `unavailable`. Claim the slot right before opening and release it after closing. Capability `ui.overlay.screen` (experimental).

## Wrap a Steam page {#route-wraps}

```tsx
const wrapped = host.routes.wrap?.("/library/app/:appid", (page) => <WithBadges>{page}</WithBadges>);
// teardown: wrapped?.dispose();
```

- Capability `routes.wrap` (available). Declare every target in `routes.wrap[]`, with the surface it occupies and a reason shown at install: the capability needs at least one target, and a target needs the capability.
- A wrap gets the page the route draws and the route's path, and returns the page to draw in its place; returning the page it got, or nothing, leaves the route as it is.
- `wrap` returns a disposable that removes that wrap; disposing it again does nothing. When several plugins wrap one route, the host applies the wraps in plugin priority order: the highest-priority plugin's wrap is the outermost. A wrap that throws is removed for that plugin only.
- In the simulator, wraps apply to the Home (`/library/home`) and to your plugins' pages.
- To add to the Home, prefer a section; wrap the Home only to replace it whole.

## Add game menu entries or fill the recents row {#app-menu}

```ts
const off = host.appMenu?.register({
  id: "main",
  entries: ({ appId }) => [{ id: "add", label: t("Add to list"), onSelect: () => addToList(appId) }],
});

const recents = host.homeRecents?.provide({
  content: () => ({ appIds: picks, title: t("Picks"), largeFirstTile: true }),
});
// recents?.requestRender() after the picks change; recents?.dispose() gives the row back
```

- `ui.appmenu` (experimental): entries for one game's context menu, given as data. `entries` runs while Steam draws the menu, so keep it synchronous and quick. The host places one block per plugin, in priority order; more than 5 top-level entries fold into one submenu named after your plugin.
- `ui.home.recents` (experimental): for the holder of `surface.home.recents`. Your games show in Steam's own tiles, with their art, focus and sounds; `content()` runs during Steam's renders, so read from memory.
- App ids are numbers everywhere in the contract: Steam's unsigned 32-bit app id, shortcuts included.

## Add a tab to the Library {#library-tabs}

```ts
const tab = host.libraryTabs?.add({
  id: "unplayed",
  title: t("Unplayed"),
  apps: unplayedIds,
  place: { after: "Installed" },
  action: { label: t("Refresh"), run: () => refresh() },
  onStatus: (s) => s.kind === "failed" && log.warn(s.detail),
});
// tab?.update({ apps: next }) when the list changes; tab?.remove() takes it away
```

- `ui.library.tabs` (experimental): your tab sits in the Library's own strip, at `start`, at `end` (the default) or right after a client tab, and shows your apps in your order with the client's grid, focus and menus. The title shows as given, with the count beside it.
- No claim is needed to add tabs; to hide one of the client's tabs (`host.libraryTabs.hide("Soundtracks")`), hold `surface.library.tabs`.
- At most 16 tabs per plugin and 20,000 apps per tab. Statuses: `shown` once, `failed` (with `not-found`, `crashed` or `other`) and `unavailable`, after which the tab is gone. Your teardown should remove what you added.
- The simulator offers this capability; ShelvesHub offers it as an experiment that needs developer mode. The simulator's Library has the client's tabs for the chosen screen, a sort and a filter, and devtools to make the strip not found or your tab's content throw.

## Keep shortcuts and the game page's main button {#shortcuts}

```ts
const made = await host.shortcuts?.create({ identity: gameKey, name, target: launcherPath });
if (made?.ok) {
  host.appDetails?.registerPrimary({
    appliesTo: (appId) => appId === made.shortcut.appId,
    snapshot: () => state.label(),   // from memory: { label, actionId, enabled, busy, icon?, progress? }
    invoke: (actionId) => start(actionId),
  });
}
```

- `library.shortcuts` (experimental): create, find, adopt (the user confirms), update and remove your own shortcuts. Every answer carries `ok`, and a refusal a reason (`conflict`, `running`, `unconfirmed`, `unavailable`, `not-found`, `held`, `declined`, `invalid`) with a readable message. Pass the `revision` you read to an update to catch a change made elsewhere.
- `ui.appdetails.primary` (experimental): the main button on the page of a shortcut you hold. Answer `snapshot` from memory; call `changed()` on the registration when the state moves. While the client launches or runs the game, its own button shows.
- Offer the same actions in the game's menu and on your page, so a missing button costs a step.
- `process.external` (experimental): `host.processes.discover()` and `resolve(path)` find the programs the user installed, with their runner; `start({ path, args })` starts one with an argument list, never a shell, after the user allows it, and answers the process to follow with `onExit`. A window in the Deck's game mode needs a shortcut: such a start answers `needs-shortcut`.
- The simulator offers all three; ShelvesHub offers only the main button, as an experiment that needs developer mode. The simulator's made-up client starts with one shortcut you can adopt and two from another device that you never see, and Play on a game page sends `app.start` about a second later.
