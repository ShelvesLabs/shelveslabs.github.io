---
nav: Capture
description: How QuickLayer learns about game starts, stops, sleep and idle: the capture port, its sources, the host events and the wakeup budget.
---

# Capture

Capture is a port the engine declares: a source starts with a sink and returns a handle that removes everything it holds. The sources implement that port and never touch storage or UI.

## Sources

| Source | Status |
|---|---|
| `host:app.events` | **Primary.** Uses the host capability `app.events` (`host.app.subscribe` and `host.app.running()`): the host is the only one that registers the Steam lifecycle listeners and removes them at teardown. Without the capability the plugin reports "Capture not available". |
| `synthetic` | Scripted scenarios and history seeding. Tests and the simulator build only. |
| `steam-client` | Fallback, **off by default** (`directSteamFallback`): would read the Steam client directly, which needs `ui.internals`. Not bound to Steam: its signal resolver returns nothing. |

### Host events to signals

| `AppEvent` | Signal |
|---|---|
| `app.start` (`confidence: "exact"`) | `app.start` at the event time |
| `app.start` (`estimated` / `unknown`) | `app.start` with an uncertain start |
| `app.stop` | `app.stop` |
| `system.suspend` / `system.resume` | `suspend` / `resume` |
| `user.idle` / `user.active` | `idle` with `idle` / `active`, or `unknown` when the confidence is `unknown` |
| `running()` at start | `app.start` dated by `since`, or with an uncertain start when `since` is missing |

## Candidate signals behind the host capability

A read-only look at a desktop Steam client (no listener registered, nothing called) found these candidates; the host maps them to `AppEvent`s, and the fallback port names them the same way. None has been exercised yet; payloads and behavior must be confirmed on a device.

| Port member | Candidate |
|---|---|
| `onAppLifetime` | app lifetime notifications of the game sessions API (start and stop) |
| `runningApps` | the running apps list of the UI store, read once at start (never polled) |
| `appName` | the app overview in the app store |
| `onSuspend` / `onResume` | suspend and resume progress notifications of the user API |
| `onActiveState` | computer active state changes (the only generic idle candidate) |

Not used: the focused app of the composition store (ambiguous without a running game), and the recent-apps collection, which mixes purchases and installs with play.

All the stores live in the shared JavaScript context, which runs while the Quick Access Menu is closed, so capture needs no backend.

## Budget

Both real sources are event-driven. The engine owns a single timer, the checkpoint, armed only while a game runs: one wakeup every 5 minutes by default, never closer than one minute (the in-game budget is one wakeup per 30 seconds).
