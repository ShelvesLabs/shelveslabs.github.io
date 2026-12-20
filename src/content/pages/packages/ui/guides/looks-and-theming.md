---
nav: Looks, density and theming
description: "The two looks of @shelveslabs/ui, client and own, its two densities, native and compact, corners and bars, and how a theme overrides its tokens."
---

# Looks, density and theming

Every size, color and corner of the library is a token, so the same pieces can follow the Steam client, take the organization's own look, shrink to a compact scale or take a theme, without a component changing.

## Two looks {#looks}

| Look | What it draws |
|---|---|
| `client`, the default | The client's own look |
| `own` | The look of the organization's mockups: the segmented group on a track, a filled primary button, ringed page rows, bordered fields, warning boxes with a start border, an inset switch knob and spaced section titles |

Set it with `look="own"` on `ShProvider`, or with `data-sh-look="own"` on any element. `client` inside it brings the client's look back.

A host can let the user choose one look for every plugin, through `host.ui.look`. `ShProvider` then draws in the look the host forces, nested roots and `data-sh-look` elements included, and switches in place when the user changes it. `useSh().look` is the look that applies, and `useSh().lookForced` says whether the host forced it.

## Two densities {#density}

| Density | Sizes |
|---|---|
| `native` | The client's own sizes |
| `compact` | The client's smaller scale: 36 px controls, 36 px rows (48 on pages), type from 11 px up, every size a whole pixel |

`density="compact"` on `ShProvider`, or `data-sh-density="compact"` on any element, swaps the size tokens of everything inside it. A host that offers `ui.density` sets it around what it draws, so a plugin root inside follows the host's choice.

The client draws its rows, buttons and text input at one size, so under a compact root the library draws its own piece in their place and tells the host once per member through `host.ui.reportFallback`.

## Corners and bars {#corners}

In the client look, the library's own boxes, lists, fields, chips, dialogs and cards round their corners as little as the client's buttons and rows, 2 px. A host that knows the user's theme rounds its corners sets `--sh-corner` on a document's root, and every radius token follows it. The own look keeps its larger corners unless a theme sets `--sh-corner`.

The client's top bar and footer take `--sh-bar-top` and `--sh-bar-bottom` (40 and 42 px). Pages leave that room, and dialogs and full lists stay between the two bars. A host that knows a theme hides the bars sets both to `0px`.

## Theming {#theming}

Tokens are declared under `:where(:root)` and every rule is scoped under `:where([data-sh-plugin])`, so neither adds specificity. A theme overrides a token on `:root`, or on `[data-sh-plugin="<id>"]` for one plugin, and a rule with a component's selector loaded later wins without `!important`.

```css
:where([data-sh-plugin="my-plugin"]) {
  --sh-accent: #8f6bff;
  --sh-switch-on: linear-gradient(90deg, #8f6bff, #2fd3c5);
}
```

- Text styles come as classes: `sh-text-title`, `sh-text-heading`, `sh-text-body`, `sh-text-desc`, `sh-text-note` and `sh-truncate`.
- The focused piece carries `sh-focus`, and a group that holds the focus `sh-focus-within`. Both names stay the same across versions, so a theme can select them.
- A switch takes `--sh-switch-on`, `--sh-switch-off`, `--sh-switch-knob` and `--sh-switch-knob-on`; a button `--sh-button-bg` and `--sh-button-text`; a focused row `--sh-focus-text`, `--sh-focus-text-dim` and `--sh-focus-knob-border`.
- A selected option inside a track or a box follows the track's corners. A theme that wants pills sets `--sh-seg-opt-radius`, `--sh-tab-radius` or `--sh-pick-radius` to `var(--sh-radius-pill)`.
- The size tokens are declared again under `[data-sh-density]`, so a theme changes compact on `[data-sh-density="compact"]`.

The [Components](/packages/ui/components/) pages switch every sample between the looks and the densities, to see a piece in each before choosing.
