---
nav: The client's pieces first
description: "How @shelveslabs/ui draws the Steam client's own components where a host lends them, falls back to its own form without them, follows the client's look, and works outside a host."
---

# The client's pieces first

Where the client has a component for the job, the library draws it, so the client's theme reaches the plugin. Where it has none, or the host cannot lend it, the library draws its own form of the same piece. A panel works either way.

## What is lent {#lent}

| Piece | The client's component the host lends |
|---|---|
| A toggle row | `controls.ToggleRow` |
| A slider row | `controls.SliderRow` |
| A plain text button | `controls.ActionButton` |
| A row that only shows a value | `controls.LabeledRow` |
| The box of a text field | `controls.TextInput` |
| A dropdown row | `choice.PickerRow` |
| A panel's section | `page.ControlGroup` |

The [UX catalog](/packages/ui/catalog/#by-origin) lists every piece that follows a component of the client's, and every piece of the library's own design.

## When the library draws its own {#own}

A piece asks for its own form when it is given something the client's component cannot draw, such as an icon, a footer hint, buttons after the row, a value's text on a slider, a colored button or a page section. It also takes its own form whenever the host lacks the member, holds it at another revision, or the member throws while it is drawn; the host hears of it through `host.ui.reportFailure`.

`own` asks for the library's piece in one place, and `look="own"` on a root for all of it:

```tsx
<ShToggleRow own label="Reduce motion" checked={reduced} onChange={setReduced} />
```

A member the host adds after the panel is drawn is used at the piece's next draw, or right away when the port has `subscribe(listener)`; the focus stays where it was.

## The client's look on the library's own pieces {#client-look}

A host can also give the client's look once, as `clientLook` on the port (`read()` and `subscribe(listener)`). Each root then sets the tokens it fills on its own element, among them the accent, text, font, corner, buttons, switches and focused rows, and follows each change, so the library's own pieces take the client's theme too.

## Typed wrappers {#client-entry}

`@shelveslabs/ui/client` has typed wrappers with the client's own props only, for the toggle row, slider row, button, text field, group and rich text. Each draws the client's component a host lends, and the library's look without it.

## Outside a host {#outside-a-host}

Without a host, give the library the client's components that `@open-gaming-tools/steam` finds in what the client has mounted, with `isShRoot` as its plugin-root rule so the library's own pieces are never taken for the client's:

```tsx
import { createClientUi } from "@open-gaming-tools/steam";
import { isShRoot } from "@shelveslabs/ui";

const clientUi = createClientUi({ react: React, pluginRoot: isShRoot });
clientUi.read();

<ShProvider pluginId="my-plugin" ui={clientUi.map}>…</ShProvider>
```

The map fills as reads find members. With an empty map, or one missing members, each piece draws its own form.
