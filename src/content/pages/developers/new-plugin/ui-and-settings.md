---
nav: UI and settings
description: Draw your panel with the @shelveslabs/ui library, declare settings with one source of values, add your own page, show game art, and reach Steam's own components when you need them.
---

# UI and settings

Your plugin's UI lives in Steam's own React tree. The template draws its panel with the `@shelveslabs/ui` library, which gives the family look on top of Steam's components, so gamepad focus, sounds and themes behave like the rest of Steam. The rest of this page is optional; the [full example](https://github.com/shelveslabs/examples/tree/main/plugins/full-plugin) has all of it, and [Steam surfaces](/developers/new-plugin/surfaces/) covers content elsewhere in Steam.

## Steam's components

The library draws with these. Reach for them directly when you want something it does not have.

```tsx
const { LabeledRow, ToggleRow, SliderRow } = host.ui.controls;
const { Picker } = host.ui.choice;
const { FocusTarget } = host.ui.focus;
host.ui.dialogs.open(<MyDialog />);
```

`host.ui` groups the components in six families: `focus` (`FocusTarget`, `moveTo`, `buttonCodes`), `dialogs` (`open`, `DialogFrame`, `ConfirmPrompt`), `choice` (`openMenu`, `ActionMenu`, `ActionMenuItem`, `Picker`, `PickerRow`), `controls` (`ActionButton`, `LabeledRow`, `ToggleRow`, `SliderRow`, `TextInput`), `page` (`ContentArea`, `ControlGroup`, `TabStrip`) and `feedback` (`LoadingIndicator`).

`focus.buttonCodes` holds the client's numbers for the physical controls under the client's own names: `OK`, `CANCEL`, `SECONDARY` and `OPTIONS` (A, B, X and Y), `DIR_UP`, `DIR_DOWN`, `DIR_LEFT`, `DIR_RIGHT`, `BUMPER_LEFT`, `BUMPER_RIGHT`, `TRIGGER_LEFT`, `TRIGGER_RIGHT`, `SELECT` and `START`. Read the numbers from it and never hard-code them; a control the host cannot read is absent.

It is partial: a host provides the families and components it can resolve on the current Steam build. Check before using a less common one, and fall back to plain markup. A component can be missing on a client, for example before the Quick Access menu has been opened in a session; a panel built only from `host.ui.controls` then draws empty.

When a capability is missing, `capabilityReason` says why, and `host.onCapabilitiesChange` tells you when that changes ([Concepts](/developers/concepts/#why-a-capability-is-unavailable)).

```tsx
const { LabeledRow, ToggleRow } = host.ui.controls ?? {};
return LabeledRow && ToggleRow ? <Rows /> : <PlainRows />;
```

## Three levels of settings

Choose the lightest level that fits.

| Level | Where | Who draws it | Good for |
|---|---|---|---|
| 1. Your panel | your Quick Access Menu panel | you | status, and actions used every session (pause, refresh, clear a history) |
| 2. Declared settings | ShelvesHub's settings for your plugin, and the end of your panel | **the host**, from `settings` in `shps.json` (or you, with `@shelveslabs/ui`) | every preference: toggles, selects, sliders, text, numbers |
| 3. Your own page | a full-page route you register | you | lists, previews, anything with logic or many options |

### Level 1: the panel

The template's panel: keep it short, since users see it every time they open your tab. Actions stay here; a preference belongs in level 2, so every place shows the same value. State kept only in memory is lost on restart; to keep it, declare `storage.local` and use `host.storage`.

### Level 2: declared settings {#declared-settings}

Describe the settings in `shps.json`:

```json
"settings": {
  "sync": true,
  "sections": [
    { "id": "general", "label": { "en-US": "General" }, "fields": [
      { "id": "greetOnStart", "type": "toggle", "label": "Greet on start", "default": true },
      { "id": "units", "type": "select", "label": "Units", "default": "metric",
        "options": [{ "value": "metric", "label": "°C" }, { "value": "imperial", "label": "°F" }] }
    ] }
  ]
}
```

- Field types: `toggle`, `select` (needs `options`), `slider` (needs `min`, `max`), `text`, `number`. Each field `id` is unique in the whole manifest and is the setting's key.
- **One source of values.** The host stores them; its settings view, the section in your panel and your own calls all read and change the same store. It offers Export, Import and Reset, and includes them in cross-device sync when `sync` is `true`. Never keep a local copy of a preference.
- Read them with `host.settings.get()`, follow changes with `host.settings.subscribe(listener)` (unsubscribe in your teardown), and write one with `set`:

```ts
const result = host.settings?.set("units", "imperial");
// { status: "ok", changed } or { status: "refused", reason }
```

- `set` never throws for a value. The host checks it against the field and refuses, changing nothing, with `unknown-key`, `wrong-type`, `out-of-range`, `not-an-option` or `too-long`. A new value reaches every subscriber (source `plugin`) before `set` returns, and is kept like a change the user made.
- Labels, descriptions and option labels can be maps of languages ([Languages](/developers/new-plugin/languages/)).
- The capability is `settings.declared`; `shps pack` infers it from your manifest.

#### In your panel: `settings.panel`

- `"host"` (the default): the host ends your Quick Access panel with a section holding every declared field, in order, drawn like its own settings view. You write no code for it.
- `"plugin"`: you draw every declared field in your panel, inside your own layout. `@shelveslabs/ui` draws them bound to the host's store:

```tsx
import manifest from "../shps.json";
import { ShDeclaredSettings } from "@shelveslabs/ui";

<ShDeclaredSettings declaration={manifest.settings} port={host.settings} locale={host.locale?.current()} />
```

- Every field's element carries the marker `data-sh-setting="<field id>"` (`ShDeclaredSettings` and `ShDeclaredSetting` add it). The host logs a warning naming each declared field it did not find in your panel, and the simulator does the same.

### Level 3: add your own page

Register a route and open it from your panel or from a [main menu entry](/developers/new-plugin/surfaces/#main-menu):

```ts
const route = host.routes.register("/my-plugin/settings", renderSettingsPage);
// in teardown:
route.dispose();
```

List the path in `shps.json` under `routes.register`, and start it with a segment derived from your plugin id or name to avoid collisions. The capability `routes.register` is experimental.

## Game art {#game-art}

With `library.read`, ask the host for a game's art instead of building image addresses:

```ts
const art = await host.library?.getAppArt(appId); // appId is a number
// art.capsule, art.header, art.hero, art.logo, art.icon: candidate addresses, in the order to try
```

- Each list is ordered by source: the user's custom art, then the client's local cache, then Steam's image CDN. Keep the first image that loads; a list may be empty.
- Never build an art address yourself, and never fetch art from a third party.
- Read the art again each time you draw the game anew: a local address changes when the image may have changed.

## The @shelveslabs/ui library {#shelveshub-ui}

The template already uses it: the panel's header, section, switch and button are its components. It is bundled into your plugin, and React still comes from the host, through the stand-in that `@shelveslabs/ui/host-react` provides.

The template's `build` script sends every `react` import to the stand-in:

```text
--alias:react=@shelveslabs/ui/host-react --alias:react/jsx-runtime=@shelveslabs/ui/host-react/jsx-runtime
```

and `bindHostReact` points it at the host's React first thing at boot, before any component draws:

```tsx
import { bootPlugin } from "@shelveshub/host";
import { ShProvider, ShQamHeader, ShSection, ShToggleRow } from "@shelveslabs/ui";
import { libraryCss } from "@shelveslabs/ui/css-text";
import { bindHostReact } from "@shelveslabs/ui/host-react";

bootPlugin("io.github.me.my-plugin", (host) => {
  bindHostReact(host.React, host.jsx);
  return host.qam?.registerPanel({
    id: "io.github.me.my-plugin",
    title: "My Plugin",
    content: () => (
      <ShProvider pluginId="io.github.me.my-plugin" ui={host.ui} surface="qam" css={libraryCss}>
        <ShQamHeader title="My Plugin" />
        <ShSection>
          <ShToggleRow label="Enable" checked onChange={() => {}} />
        </ShSection>
      </ShProvider>
    ),
  });
});
```

Your own `import { useState } from "react"` and JSX go through the same stand-in, so write components and hooks as in any React project. The [library's readme](https://github.com/shelveslabs/ui#using-the-components-without-bundling-react) lists the two limits of elements built while the bundle evaluates.

- `ShProvider` is the panel's root. Pass `host.ui` to it: with the client's focus target (`host.ui.focus.FocusTarget`), every row joins gamepad navigation. It takes the library's styles as text (`css={libraryCss}`) and scopes them under `[data-sh-plugin]`, so your styles never leak into Steam or other plugins.
- The library has no strings of its own, schedules no timers and does no polling.
- `ShDeclaredSettings` draws your declared settings (above); `ShPageShell` and `ShColumns` give your own page a layout that switches between one and two columns.

## Notifications

`host.notifications.toast({ title, body })` shows a native Steam toast tagged with your plugin id. The capability `notifications.toast` is experimental: declare it `optional` and check `host.notifications` before calling.

## Files and the clipboard

```ts
const answer = await host.files?.saveText({ suggestedName: "history.json", text });
if (answer?.ok) host.notifications?.toast({ body: `Saved ${answer.name}` });
```

Request `files.user` in `capabilities` (experimental) and check `host.files`. The host opens its own picker: the user chooses the place and may change the name, and you learn the file's name, never its folder. `openText({ accept: [".json"] })` answers the chosen file's name and text, `download({ url })` fetches an `https:` address into the chosen file, and `copyText(text)` replaces the clipboard.

Every answer carries `ok`; a refusal has a `reason` (`not-activated`, `invalid`, `too-large`, `busy`, `cancelled`, `failed`, `unavailable`) and a readable `message`. Call these from an input handler in your Quick Access panel: without an input there within the last second the answer is `not-activated`, and ShelvesHub draws its picker in that panel only, so a request from a page or a Home section answers `not-activated` or `unavailable`. A text is at most 8 MiB.

## Battery and UI mode

```ts
const start = host.battery?.current(); // { state: "discharging", level: 78 } or null
const off = host.app?.subscribe((e) => {
  if (e.kind === "ui.mode") layout(e.mode); // "gamepad" or "desktop"
});
layout(host.app?.uiMode() ?? "gamepad");
```

`device.battery` (experimental) gives the last reading and `onChange` for each whole point and each change of charger. `state` is `charging`, `discharging` or `external` (on external power without charging); `level` is 0 to 100, absent on a device without a battery; the answer is `null` while the host cannot read it. Read it when you need it: the host keeps the reading, so there is nothing to poll.

`app.events` carries the client's presentation: `uiMode()` answers `gamepad` (Big Picture included), `desktop`, or `null` while unknown, and each change arrives as a `ui.mode` event.
