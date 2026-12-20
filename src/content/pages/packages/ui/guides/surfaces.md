---
nav: Surfaces
description: "Where a @shelveslabs/ui screen lives on the Steam Deck: the Quick Access panel, a column beside it, cards in a layer, a page, a screen, a dialog and a mark on a tab, with their widths."
---

# Surfaces

A plugin's screen lives in one of the client's places, each with its own width on the Steam Deck. `ShProvider` takes the surface its root draws on with `surface`: `qam`, `sidecar`, `page`, `modal` or `strip`. The samples in [Components](/packages/ui/components/) are drawn at the widths below, and the [UX catalog](/packages/ui/catalog/#by-surface) lists the pieces drawn on each.

| Where | Width on the Steam Deck | `surface` |
|---|---|---|
| Quick Access panel | 300 px | `qam` |
| Side panel, beside the Quick Access panel | 506 px | `sidecar` |
| Settings navigation | 288 px | `page` |
| Page | 566 px | `page` |
| Screen | 854 px | `page` |
| Dialog on the screen | 854 px | `modal` |
| A tab in the client's strip | the tab's icon | `strip` |

The [UI Studio](/packages/ui/studio/) draws a panel, a side panel, a page, a screen and a dialog at these widths.

## A column beside the panel {#sidecar}

`ShSidecarColumn` draws a column in a space the plugin gives, a box that can move, resize or go, and follows it. It draws in place, inside the Quick Access panel's page, which is where the client's navigation hears the D-pad and its shortcuts. Left and right lead out by default; up and down stop at the column's ends.

```tsx
<ShSidecarColumn space={space} label="Crew" onClose={close} exits={["right"]} onLeave={toPanel}>
  <ShSidecarPanel tabs={tabs} inset>{rows}</ShSidecarPanel>
</ShSidecarColumn>
```

A plugin that fills an element of its own gives `elementSpace(element)`: the element's size, followed as it changes. [A side tab for a plugin](/packages/side-tab-for-a-plugin/) builds one step by step, with tabs, a list and its detail, conversations and cards.

## Cards in a layer {#card-layer}

`@shelveslabs/ui/card-layer` is such a column for cards that only show until the focus is sent to them: a stack, a list or a grid with a leading card. Their widths follow the interface's text size and never pass the space, and their sizes and colors are the `--sh-layer-*` tokens.

```tsx
const space = elementSpace(root);

<ShCardLayer space={space} label="Suggestions" back={["right"]} entry={cards}>
  <ShCardArrangement layout="stack">{list}</ShCardArrangement>
</ShCardLayer>
```

## Over a whole screen {#overlays}

A layer over a screen is out of the client's navigation, so `ShSideNav` and `ShOverlaySearch` move the focus themselves; see [Focus and the gamepad](/packages/ui/guides/focus-and-the-gamepad/#overlays).

## Dialogs {#dialogs}

`openShModal(place, (close) => <ShModal … />)` and `openShConfirm(place, props)` open a dialog on the host's modal stack from code that runs outside a render, such as a menu action or a route. `place` is a root's context (`useSh()`) or `{ ui: host.ui, pluginId, css: libraryCss }`. Each returns a handle whose `close()` takes the dialog off the stack, or `null` when the host has no modal stack.

## A mark on a tab {#strip}

A plugin that draws its own tab in the client's strip puts the icon in a root on the `strip` surface, which takes the tab's color and font, and names the tab with the mark's label:

```tsx
const title = nameWithMark("My Plugin", mark); // "My Plugin, 3 unread"
const icon = (
  <ShProvider pluginId="my-plugin" surface="strip" css={libraryCss}>
    <ShMarkedIcon icon={<MyIcon />} size="strip" mark={mark} labelInName />
  </ShProvider>
);
```
