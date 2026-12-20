---
nav: UI library
description: "@shelveslabs/ui: design tokens, CSS and React components for plugins that draw inside the Steam client."
---

# @shelveslabs/ui

Design tokens, CSS scoped to a plugin's root, React components that join Steam's gamepad navigation, and the same markup for code without JSX. A host that loads the plugin lends it React and the client's components. The library has no texts of its own: every label comes from the plugin.

## Install

```sh
pnpm add @shelveslabs/ui@next
```

The version is 1.0.0-beta.3. React 18 or newer is an optional peer dependency, provided by the host.

## First use

Import the tokens and the base styles once, then draw the panel inside a `ShProvider`:

```tsx
import "@shelveslabs/ui/tokens.css";
import "@shelveslabs/ui/base.css";
import { ShProvider, ShQamHeader, ShToggleRow } from "@shelveslabs/ui";
import { useState } from "react";

export function Panel() {
  const [on, setOn] = useState(true);
  return (
    <ShProvider pluginId="my-plugin" surface="qam">
      <ShQamHeader title="My Plugin" />
      <ShToggleRow label="Enable" checked={on} onChange={setOn} />
    </ShProvider>
  );
}
```

With the host's `FocusTarget` in `host.ui.focus`, every row, button and tab joins the gamepad navigation; without it they are plain elements reached by Tab. If your bundler cannot import CSS, pass `css={libraryCss}` from `@shelveslabs/ui/css-text` to `ShProvider`.

## Build a screen without code

The [UI Studio](/packages/ui/studio/) puts these components together on a panel, a page or a dialog at the Steam Deck's size, with test data and local interactions, and exports the screen as a React and TypeScript app that builds without it.

## What it holds

- Rows, buttons, fields, dropdowns, menus, dialogs, tabs, pages, tiles, shelves, media cards and feedback with toasts.
- Pickers, charts, tables, slides, a gallery, trees, a QR code and more, each in its own entry such as `@shelveslabs/ui/pickers`.
- `@shelveslabs/ui/host-react`, the stand-in a bundle aliases `react` to so that it carries no React of its own.
- Two looks, `client` and `own`, and two densities, `native` and `compact`, set by tokens a theme can override.

Every component, hook and helper has a page in [Components](/packages/ui/components/), with live samples of each state at the Steam Deck's size, the props read from the published types and uses to copy.

## In this area

- [UX catalog](/packages/ui/catalog/): the pieces by the surface they are drawn on, by whether they follow the client's own component, and by the entry to import them from.
- [Components](/packages/ui/components/): every piece, family by family, with live samples.
- [UI Studio](/packages/ui/studio/): screens built from the real components, exported as code.
- Guides: [Looks, density and theming](/packages/ui/guides/looks-and-theming/), [Focus and the gamepad](/packages/ui/guides/focus-and-the-gamepad/), [The client's pieces first](/packages/ui/guides/client-pieces-first/), [Surfaces](/packages/ui/guides/surfaces/), [Settings from the manifest](/packages/ui/guides/declared-settings/) and [Without bundling React](/packages/ui/guides/without-react/).

## Links

- [A side tab for a plugin](/packages/side-tab-for-a-plugin/): a column beside the Quick Access panel, with tabs, a list and its detail, conversations and cards.
- [npm](https://www.npmjs.com/package/@shelveslabs/ui)
- [Repository](https://github.com/shelveslabs/ui)
- [README](https://github.com/shelveslabs/ui#readme): every entry, the looks, theming, density and bundling without React.
