---
nav: Focus and the gamepad
description: "How @shelveslabs/ui pieces join the Steam client's gamepad navigation, show the focus, scroll long text, and move the focus themselves where the client's navigation does not reach."
---

# Focus and the gamepad

A plugin on the Steam Deck is used with the D-pad and the buttons first. The library's pieces join the client's own navigation, so the focus moves through them as it moves through the client's rows.

## Joining the client's navigation {#navigation}

With the host's `FocusTarget` in `host.ui.focus`, every row, button, chip, tab and card joins Steam's gamepad navigation. Without it they fall back to plain elements reached by Tab, so a panel still works with a keyboard.

`ShFocusable` makes a stop of a piece of the plugin's own, with the same 2 px white ring. Under the host's `FocusTarget` the focused piece carries the `sh-focus` class, and a group that holds the focus `sh-focus-within`.

## What every piece keeps {#accessibility}

- The state of a piece is never shown by color alone: a selected or checked option is told by its fill and its text.
- The focus shows even when the client adds no focus class of its own.
- In pointer mode, targets grow to 44 px.
- The library has no texts of its own: every label comes from the plugin, in the plugin's language.
- It schedules nothing outside a gesture in progress, such as a row held or grabbed to reorder, and undoes that work when the gesture ends.

## Text that does not fit {#scrolling-text}

A name in a list stays on one line, cut with an ellipsis. Inside `ShScrollingText`, from `@shelveslabs/ui/scrolling-text`, it moves to show the rest while its row or card has the focus, and goes back to the start when the focus leaves. It stays still under reduced motion.

```tsx
import { ShScrollingText } from "@shelveslabs/ui/scrolling-text";

<ShRow label={<ShScrollingText>{game.name}</ShScrollingText>} onActivate={open} />
```

## Sections that stay as the user left them {#kept-sections}

`ShKeptSection` is a collapsible section that opens as the user last left it, kept by id in a memory the plugin makes once with `createShSectionMemory`, over the place it chooses: its storage on the device, its settings, or nothing.

```tsx
const sections = createShSectionMemory({
  get: (key) => storage.read(key),
  set: (key, value) => storage.write(key, value),
});

<ShKeptSection id="tools" memory={sections} title="Tools" defaultOpen={false}>
  <ShActionGroup fill actions={tools} />
</ShKeptSection>
```

## Where the client's navigation does not reach {#overlays}

A layer drawn over a whole screen is out of the client's navigation. The pieces of `@shelveslabs/ui/overlays` move the focus themselves:

- `ShSideNav` is a column at the screen's edge. Up and down go through its items and wrap at the ends, it opens on the item it is given, and B, the direction away from its edge or a pointer outside it close it.
- `ShOverlaySearch` is a field with its results under it. It searches on Enter, or by itself a while after the last change, and up and down go between the field and the results.

```tsx
import { ShOverlaySearch, ShSideNav } from "@shelveslabs/ui/overlays";

<ShSideNav label="Shelves" items={rows} current={here} onPick={go} onClose={close} />
```

## Dialogs and the focus {#dialogs}

A modal or a confirm drawn in place gives the focus back to what had it when it opened, if that is still there. `openShModal` and `openShConfirm` open a dialog on the host's modal stack from code that runs outside a render, such as a menu action; see [Surfaces](/packages/ui/guides/surfaces/#dialogs).
