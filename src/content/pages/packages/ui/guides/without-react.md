---
nav: Without bundling React
description: "How a plugin uses @shelveslabs/ui with the host's React instead of its own, binds the client's React without a host, and draws the same markup without JSX."
---

# Without bundling React

The components import `react`, and a plugin receives React from the host only when it boots. A plugin's bundle can therefore carry no React of its own.

## The host's React {#host-react}

Alias `react` to the stand-in when bundling:

```sh
esbuild src/index.tsx --bundle --format=iife --jsx=automatic \
  --alias:react=@shelveslabs/ui/host-react \
  --alias:react/jsx-runtime=@shelveslabs/ui/host-react/jsx-runtime
```

Then bind the host's React first thing at boot:

```tsx
import { bindHostReact } from "@shelveslabs/ui/host-react";

export function boot(host) {
  bindHostReact(host.React, host.jsx);
  return host.qam?.registerPanel({ id: "weather", title: "Weather", content: () => <Panel /> });
}
```

The plugin's own `import { useState } from "react"` and its JSX go through the same stand-in. Contexts, `memo` and `forwardRef` components, classes and constant elements built while the bundle is evaluated are made on the host's React at their first use. Two limits: an element built that early works as a child or a prop of a later element, not as a component's whole return value, and a `memo` or `forwardRef` component built that early must be drawn through JSX.

## Without a host {#client-react}

Without a host, alias the same way and bind the client's React as soon as the plugin has it. When the host passes no React, `bindClientReact(client)` binds the React and ReactDOM the plugin was given. `createHostRoot(container)` makes a root of its own, or answers `undefined` where the ReactDOM given has no `createRoot`; there, draw with `createPortal(children, container)` from a tree already on screen.

```tsx
import { bindClientReact, createHostRoot, createPortal } from "@shelveslabs/ui/host-react";

export function mount(client, place) {
  if (!bindClientReact(client)) return null;
  const root = createHostRoot(place);
  if (!root) return () => createPortal(<Panel />, place);
  root.render(<Panel />);
  return null;
}
```

## Without JSX {#vanilla}

`@shelveslabs/ui/vanilla` gives `h()` and `shKit()`, the components' markup without JSX. `tokens.css` and `base.css` work without JavaScript.

## Without importing CSS {#css-text}

If the bundler cannot import `.css`, pass `css={libraryCss}` from `@shelveslabs/ui/css-text` to `ShProvider`, or call `ensureStyles(document, libraryCss)` from `@shelveslabs/ui/vanilla` without React. Nested roots, and the dialogs a root opens on the host's modal stack, hold the same stylesheet in the document they are drawn in.
