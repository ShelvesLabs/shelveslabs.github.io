---
nav: Own integrations
description: What a plugin declares, what the host tears down and what the plugin undoes itself, and how to ship an integration the host has no capability for yet.
---

# Own integrations

A plugin does not wait for the host to offer a capability for everything it wants to do. It uses the host's declared APIs, adds its own logic, adapters and backend where the platform allows it, and ships the result from its own source. This page says what you declare, what you undo, and what the host promises while you do it.

## What you declare

An API that reaches outside your plugin's own view needs a line in `shps.json`. The host can refuse the call, and the install screen shows the line.

| You use | You declare |
|---|---|
| a host feature (`host.mainMenu`, `host.library`, `host.app`…) | the capability in `capabilities`, `required` or `optional` |
| a backend | `backend` with `entry`, `runtime` and every callable name in `methods`; `backend.rpc` and `backend.events` in `capabilities` |
| a backend that exists on some platforms only | `backend.platforms`, and `backend.rpc` as `optional` |
| files outside your own folders | `backend.writes`: each path, its purpose and `replace` or `edit`; `backend.writes` in `capabilities` |
| a program shipped in the package | `binaries[]` with platforms and SHA-256; `process.spawn` |
| a local port | `network.listen` |
| a Steam area two plugins may want | `surfaces`, and a claim at runtime |
| a route you wrap or add | `routes.wrap` or `routes.register` |
| the OS you run on | `platforms`, listing only what you tested |

Using an API without its declaration is a bug, and a host may refuse it. Declare `optional` what you can do without, and check for it before use.

## Unknown capabilities

A capability name the host does not know is reported as `unavailable`, like any it does not offer. Declaring a name the host does not offer does not implement the service.

- `required`: the plugin is not activated, and its panel says "Requires …".
- `optional`: the plugin is activated and must work without it.

Use `optional` for anything your plugin can skip. Use `required` only when it cannot work without the capability, so that a host that lacks it says so instead of showing a plugin that does nothing.

## What the host removes, and what you remove

The host removes what you registered **through its API**, after your teardown: panels and tabs, routes and route wraps, main menu entries, Home sections, overlay cards, sidecar tabs, surface claims, subscriptions and the timers its helpers created. It also stops your backend.

It cannot know about anything you changed yourself. Your teardown, and your backend's `_unload`, must undo:

- listeners, observers and timers you created with the platform's own functions (`addEventListener`, `setInterval`, `MutationObserver`);
- elements you added to the page or styles you injected yourself;
- values you patched on objects you did not create;
- files you wrote outside your folders, when they should not outlive you;
- processes your backend started that should stop with it.

A leftover of this kind is yours: the host neither sees it nor cleans it, and the conformance kit cannot flag it.

## An integration from your own source

When the host has no capability for what you want, build it in the package: frontend logic, an adapter over what the platform offers, a backend that does the work outside the Steam client. Publish it from your own repository and catalog, like any plugin ([Publish](/developers/publish/)).

Your bundle runs in the Steam client's shared context, not in the window that shows your UI. An adapter there that listens for `visibilitychange` on `document` or `focus` and `blur` on `window` receives nothing from the Big Picture window. Use the host's events (`host.app`, `host.events`) or poll from your backend instead.

What the host guarantees then:

- install checks, signatures, ownership, per-plugin logs and failure isolation, as for every plugin;
- teardown of what you registered through its API (above);
- the declared permissions: a write outside your folders, a binary, a port, a system privilege are what the install screen showed, and nothing else;
- the performance budget: a plugin that keeps exceeding it is quarantined.

What it does not guarantee:

- that anything you reached outside the declared APIs keeps working across Steam client updates, SteamOS versions or host releases;
- that two plugins doing the same thing outside the host's API do not collide;
- that it works on another platform. List only the platforms you ran it on.

When the same need appears in several plugins, or a host has to authorize each operation, coordinate plugins or give the same behavior on every platform, the host adds a capability. Until then, the plugin owns the integration. Describe it in your README as experimental, and declare the capabilities it needs `optional` where you can.

## Programs your backend starts

A backend runs as the user and can start programs. On the Steam Deck in the gaming UI, a program a backend starts outside the Steam client does not appear in front: the compositor keeps showing the game or the Steam client. Launching something visibly goes through a Steam shortcut, which the client starts like any game; a launcher that opens its own window and closes it returns control to the client. Test on the device; the desktop mode and the other platforms behave differently.

## Report results by where they ran

The simulator is a browser copy of the host. A pass there says your logic works against the contract, not that it works in a Steam client. When you report a result, in your README or an issue, give the environment: the simulator, or the real client with its build, the OS version and the architecture. Keep the two apart; the conformance badge, the same way, covers only the host and system it ran on.
