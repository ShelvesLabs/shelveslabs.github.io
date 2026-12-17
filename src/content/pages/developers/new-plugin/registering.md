---
nav: Registering with the host
description: Self-registration with bootPlugin and forPlugin, the pending queue, one view per activation, and teardown exactly once.
---

# Registering with the host

A plugin attaches itself to the host by **self-registration** (contract 2.0). There is no global registry to write into: the plugin asks the host for a view bound to its own id and registers everything through it.

## The shape

```ts
export const PLUGINS_PENDING_GLOBAL = "__SHELVES_PLUGINS_PENDING__" as const;
export type PluginBoot = (host: PluginHost) => void | (() => void);
export interface PendingPluginBoot { readonly pluginId: string; readonly boot: PluginBoot; }

// HostApi 2.0
forPlugin(pluginId: string): PluginHost;

// from @shelveshub/host
export function bootPlugin(pluginId: string, boot: PluginBoot): void;
```

- **`forPlugin(pluginId)`** returns a `PluginHost`: the per-plugin view of the host (lifecycle, rpc, routes, qam, notifications, settings, logger, storage, ui, handshake), bound to that id. Everything registered through it is tracked under your id.
- **`bootPlugin(pluginId, boot)`** connects your plugin to that view, whenever the host is ready. It comes from `@shelveshub/host`.

## Your entry point

```tsx
import { bootPlugin, type PluginHost } from "@shelveshub/host";
import { ShProvider, ShQamHeader, ShSection, ShToggleRow } from "@shelveslabs/ui";
import { libraryCss } from "@shelveslabs/ui/css-text";
import { bindHostReact } from "@shelveslabs/ui/host-react";
import { id, name } from "../shps.json";

function Panel({ host }: { host: PluginHost }) {
  return (
    <ShProvider pluginId={id} ui={host.ui} surface="qam" css={libraryCss}>
      <ShQamHeader title={name} />
      <ShSection>
        <ShToggleRow label="Enabled" checked onChange={() => {}} />
      </ShSection>
    </ShProvider>
  );
}

bootPlugin(id, (host) => {
  bindHostReact(host.React, host.jsx);
  const removePanel = host.qam?.registerPanel({ id, title: name, content: () => <Panel host={host} /> });
  return () => removePanel?.();
});
```

This is the template's entry point, shortened. `bindHostReact` points the library's React stand-in at the host's React; [UI and settings](/developers/new-plugin/ui-and-settings/#shelveshub-ui) explains it.

- The id passed to `bootPlugin` must be the `id` in `shps.json`; the template reads it from there. The host hands out a view for an id only to the bundle installed with that id; `forPlugin` with any other id throws.
- Call `bootPlugin` synchronously, at the top level of the bundle. The host hands out views only while it evaluates your bundle, so never move the call behind a timer, a promise or an event.

## What bootPlugin does

1. If `window.__SHELVES_HOST__?.forPlugin` exists, it calls `boot(forPlugin(pluginId))` immediately and hands the returned teardown to that view's `lifecycle.onUnmount`, guarded to run once.
2. Otherwise it pushes `{ pluginId, boot }` onto `window.__SHELVES_PLUGINS_PENDING__`, creating the array if it is missing.
3. When the host installs, it drains that queue **in order**, boots each entry, and clears the array. A boot that throws marks only that plugin as failed ("Failed to start", with the error in its logs and a Retry action); the next entries still boot. There is no automatic retry.

You never need to know which case happened.

## One view per activation

Each activation (first boot, re-enable, update) gets a **fresh** view, bound to your id and carrying the current version. At teardown the previous view is invalidated: calls that change something throw `PluginViewDisposedError`, and reads become no-ops that log once. Never keep a view in a module-level variable across activations; use the one your `boot` receives.

## Teardown, exactly once

If `boot` returns a function, that function is your **teardown**. The host runs it **exactly once** when it unloads your plugin: disable, uninstall, hot-swap (update) or hub stop.

Rules that keep you inside the conformance checks:

- Undo everything you did: timers, listeners, observers, subscriptions, DOM you added.
- Make the teardown safe to call on a half-finished boot (the host may stop you during injection).
- Never let teardown throw. Wrap each step and log failures.
- After teardown, ignore late async results (a `live` flag is enough).

The host also removes whatever you registered through it (panels and tabs, routes and route wraps, main menu entries, Home sections, hidden Home blocks, the screen overlay, overlay cards, sidecar tabs, surface claims, subscriptions, and the timers its helpers created) after your teardown, and reports what was still on the Home or beside the menu as a leak. A forgotten registration does not outlive you, but a forgotten `setInterval` does. What you changed without the host's API is yours to undo: see [Own integrations](/developers/new-plugin/own-integrations/#what-the-host-removes-and-what-you-remove).

## Pre-release hosts

A host reporting a pre-release contract (`2.0.0-rc.N`) does **not** satisfy `">=2.0.0 <3.0.0"`. To test against a pre-release host, declare `">=2.0.0-0 <3.0.0"` or run the host in developer mode; the simulator accepts pre-releases unless started with `--strict-api`.
