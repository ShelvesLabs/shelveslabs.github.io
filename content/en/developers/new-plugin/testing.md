---
nav: Testing
description: Run your plugin in the simulator, then add unit tests and the SHPS conformance kit.
---

# Testing

You can test a plugin completely on your PC. Start with the simulator, which the template's `dev` script already runs. Add unit tests and the conformance kit when the plugin grows; the [full example](https://github.com/shelveslabs/examples/tree/main/plugins/full-plugin) has both, ready to copy.

## The simulator

```sh
npm run dev
```

The template's `dev` script starts the simulator, `shps-dev`, on your plugin folder and opens the page. It builds the plugin with its `build` script at start when the bundle is missing or older than the sources, and again each time a source file changes; the plugin reloads in place. Options go after `--`: `npm run dev -- --python`, or `pnpm dev --python` with pnpm. `npm run dev -- --help` lists them. From a project that has `@shelveshub/dev-host` installed, `shps dev` starts the same simulator and hands it every option.

`shps-dev` runs your plugin in a browser copy of a multi-plugin ShelvesHub, on the Steam Deck's screen in the client's own pixels (854×534 at its automatic scale) or on the desktop client's Big Picture window (1470×923):

- the Quick Access Menu with the ShelvesHub tab, which holds the plugin list (each panel opens from its row, and the eye on a row pins a tab of its own for that plugin; the hub's **A tab per plugin** setting pins all of them), pending updates and **Screen areas** (who holds each contested area, who waits, and the priority, which you reorder);
- the side panel with your plugin's state, its screen areas, declared settings (Export, Import, Reset), "Failed to start" with Retry, notifications, and logs filtered by level and source;
- the [Steam surfaces](surfaces.md): the main menu, the Home with its recent games row, sections, native blocks and screen overlay, the Library with the client's tabs and yours, a game's page with its main button and its menu, your own pages, toasts, and the cards beside the Quick Access Menu;
- devtools: each slot's holder and waiting plugins (with "Give to"), the client's language, the toast style, Start game, End for a launched game, User idle and the UI mode switch for `app.events`, **Time and power** (below), the simulated folder and clipboard of `files.user`, the Library's failures, the made-up client's shortcuts and how it answers, the made-up device's programs, the lifecycle events and, per plugin, the activations, views issued, pending timers and the last teardown's leaks, each backend's state and when it starts, and the advertised capabilities, which you can change. The simulator offers more than the hub does today; the switch **Only what the hub offers** limits the map to the hub's, so you see what a plugin gets there.

The toolbar's **Language** switch and the devtools' **Client language** (the client's 30 languages) set the language the client reports to your plugin; turn on **Ask to restart, as the client does** to see the change arrive only after a client restart, as on a device. The simulator's own texts are in English; the client's screens (Home, menus, Library, game page, footer, tabs) and the hub's texts also come in Brazilian Portuguese. The keyboard stands in for the gamepad: arrows for the D-pad, Enter for A, Backspace or Esc for B, X and Y, `[` and `]` for L1 and R1, `,` and `.` for SELECT and START, Q for the Quick Access button, M for the STEAM button and O for a game's options button. As on the client, focus starts on the shown tab, right enters your panel where focus last was, B in the panel goes back to the tabs and B again closes the menu, and the footer shows the focused element's hints.

Focus inside your panel moves the way the client moves it, so a row that walks the wrong way on a device walks the wrong way here too:

```tsx
const { FocusTarget } = host.ui.focus;
<FocusTarget flow-children="row">{options}</FocusTarget>;
```

A focus target that holds two or more others lays them out by `flow-children` when it says `row` or `column`, and otherwise by its element's style: a flex row is a row, a grid moves both ways, and anything else, `inline-flex` included, is a column. In a row only left and right move between the children, and up and down leave the group; in a column it is the other way round. The UI library's `flow="horizontal"` passes `row` for you. Past your panel's groups, left goes back to the tabs and right opens your side panel, if it has one.

The simulator builds again on every save, runs your teardown once, then evaluates the new bundle, without reloading the page. A build that fails shows beside the plugin, in the ShelvesHub tab and on the plugin's page, with the end of its output and a button to copy it, while the screen keeps the previous build. A plugin's page also carries a warning, with a diagnostic you can copy, when the plugin booted without a panel, read a member the host does not offer or a component name the contract does not have, or called a backend method outside `backend.methods`; each names the step, the contract version, the capability and what to do.

Pass several plugin folders to see them side by side: their order on the command line is their install order, which decides who gets a contested slot until you reorder them in Screen areas.

| Option | Use it to |
|---|---|
| `--python` | run your Python backend and route RPC to it. The interpreter is the one in `SHPS_PYTHON`, else `python3`, `python` or `py -3`; the simulator refuses one below 3.11 and says which it found |
| `--no-rebuild` | never run a plugin's `build` script, for a bundler of your own |
| `--port <n>`, `--host <addr>` | change the port (4870; `0` picks a free one) or the bind address |
| `--host-first` | install the host before the bundles are evaluated, instead of queueing `bootPlugin` first |
| `--strict-api` | refuse draft contracts, as a released hub would |
| `--locale <tag>` | start the client in another language ([Languages](languages.md)) |
| `--source <id>=other` | install a plugin from another source: its tab starts hidden |
| `--synthetic-tabs <n>` | add made-up plugins (0 to 64), to see the rail with many tabs |
| `--catalog <file>` | load a `shps-catalog` file for the Catalog page (repeatable) |
| `--host-folders` | give backends this computer's runtime and configuration folders instead of the simulated ones, and no `SHPS_DEV_SYSFS` |

To try an update, put a built higher version of your plugin in its folder's `next/` folder: the ShelvesHub tab offers it, and "Update" hot-swaps to it. The [example plugins](https://github.com/shelveslabs/examples/tree/main/plugins) show one surface each: a main menu entry, a Home patch, the recents row, Home sections, a hidden Home block, a screen overlay, a game's menu, overlay cards as a block and as the whole area, and a pending update.

### Time, sleep and battery

The simulator keeps its own clock. Inside your bundle, `Date`, `performance.now`, `setTimeout` and `setInterval` follow it; `window.setTimeout` and `globalThis.Date` stay on the computer's clock. The devtools' **Time and power** section sets:

- **Speed**: 1×, 10×, 60× or 600×. At 60×, a one-minute timer fires after one real second.
- **Skip 5 min** and **Skip 30 min**: the time passes at once, and every timer due on the way fires in order, each seeing its own time.
- **Suspend** and **Resume**, each sending its event as `exact`, `estimated` or `unknown`, or no event at all. With **Resume event: no event**, the device wakes without a `system.resume`, as when the client misses one. **Sleep 20 min** suspends, lets 20 minutes of wall time pass and resumes. While asleep, the monotonic clock (`performance.now`) and your timers stop and `Date.now()` keeps going, as on Linux.
- **Repeat last event** sends the last app event again, unchanged. **Late start** sends the last `app.start` again with its original time, after whatever came since, such as its stop.
- **Battery**: the level and the charger. The level falls faster while a game runs and rests while asleep. Your frontend reads it with `host.battery` and hears each whole point and each charger change; with `shps-dev`, your backend reads `capacity` and `status` under `$SHPS_DEV_SYSFS/class/power_supply/BAT1/`, laid out like Linux's `/sys`.

`host.files` opens the simulator's picker over a folder kept in memory: a save or a download lands there under the name you confirm, and an open takes one of its files or one from your computer. Each request needs an input in your plugin's Quick Access panel within the last second, as on the hub; after an input anywhere else, such as a page or a card, the request answers `unavailable`.

To script a long run without the page, drive the library's simulator from a test and skip ahead on its clock instead of using fake timers:

```ts
import { readFileSync } from "node:fs";
import * as React from "react";
import * as ReactDOM from "react-dom";
import * as jsx from "react/jsx-runtime";
import { DevHost, parseManifest } from "@shelveshub/dev-host";

const parsed = parseManifest(JSON.parse(readFileSync("shps.json", "utf8")));
if (!parsed.ok) throw new Error(parsed.errors.join("; "));
const host = new DevHost({ react: { React, ReactDOM, jsx } });
host.register({ manifest: parsed.manifest, code: readFileSync("dist/index.js", "utf8") });
host.start();
host.setGameRunning(true);
await host.clock.skip(30 * 60_000);
await host.sleepFor(20 * 60_000, "exact", "none"); // a lost resume
host.repeatAppEvent();
await host.clock.skip(15 * 60_000);
host.setGameRunning(false);
```

### Your backend

`host.rpc.call` goes to your Python backend with `--python` ([Backend](backend.md#run-it-in-the-simulator)); otherwise to a JavaScript mock, `dev/mock-backend.js` (or `shpsDev.mockBackend` in `package.json`); otherwise it is rejected, as on a hub with no backend for the plugin. Only the methods in `backend.methods` can be called.

```js
export default function createBackend(ctx) {
  let total = 0;
  return {
    add({ amount = 1 }) {
      total += amount;
      ctx.emit("total-changed", total); // arrives through host.events
      return { total };
    },
  };
}
```

Backends see `XDG_RUNTIME_DIR` and `XDG_CONFIG_HOME` pointing at the simulated client's folders, and `SHPS_DEV_SYSFS` at the simulated battery's, which `shps-dev` prints at start.

#### When it starts and stops

```json
"capabilities": { "backend.rpc": "optional" },
"backend": { "entry": "backend/main.py", "runtime": "python3", "methods": ["add"] }
```

A backend declared like this starts on `call`, the default of `backend.start` ([Backend](backend.md#when-it-starts)). The simulator follows it, for the Python process and the mock alike:

1. After your plugin starts, the backend is **idle**: no Python process runs and the mock's function has not been called. Your plugin's page in the side panel shows "idle", and the devtools' plugin list shows the state and "starts on call".
2. Make your first call. The backend starts for it, and the plugin list offers **Stop backend now**.
3. Let 120 s pass with no call and the simulator stops it, as ShelvesHub does. The 120 s run on the simulator's clock: at **Speed** 60× they take two seconds, **Skip 5 min** passes them at once, and they do not pass while the device is asleep. **Stop backend now** skips the wait. A call still in flight keeps the backend running.
4. Call again. The call gets a new process, or a fresh instance of the mock, so whatever your backend kept only in memory is gone. If your plugin now shows something wrong, keep that state in your settings or runtime folder, or declare `"start": "activation"`.

With `"start": "activation"` the backend starts with `shps-dev` (the mock when the page loads) and is never stopped for idleness. The simulator reads `shps.json` as you wrote it. A manifest that declares `backend.methods` without requesting `backend.rpc` runs on call here, and the first call writes a warning in the log, because the hub starts that backend at activation; if you leave the capability to `shps pack`, write it in `capabilities` to see here what a hub will do. `shps-dev` reads the `backend` block when it starts; restart it after you change `start`.

In a script like the one above, give `register` the mock and skip the idle period on the clock:

```ts
import { BACKEND_IDLE_MS, mockBackend } from "@shelveshub/dev-host";
import * as mock from "./dev/mock-backend.js";

const { id } = parsed.manifest;
const backend = mockBackend(mock, { pluginId: id, emit() {}, log: console });
host.register({ manifest: parsed.manifest, code: readFileSync("dist/index.js", "utf8"), backend });
host.start();
host.get(id)?.backend.idle; // true until the plugin's first call
await host.clock.skip(BACKEND_IDLE_MS); // after a call: idle again, and the next call starts fresh
```

### Open a view from a link

Query parameters open the page in a given state, to share it or take a screenshot: `scene=` (`hub`, `plugin`, `sidecar`, `settings`, `logs`, `hidden`, `failed`, `overlay`, `route`, `game`, `closed`, `mainmenu`, `appmenu`, `areas`, `catalog`, `sources`, `library`, or `steam-notifications`, `steam-friends`, `steam-settings`, `steam-performance`, `steam-music`, `steam-help`) with `plugin=<id>`, `screen=deck|desktop` for the client's screen, `toast=client|hub`, `tabs=<n>`, `locale=<tag>`, `order=host-first`, `strict=1` and `perfLevel=0..4`.

### What it simulates

The simulator runs the reference code of `@shelveshub/host`, so a plugin gets the contract 2.0 shape: the manifest checks, the lifecycle, `rpc`, `routes`, `mainMenu`, `appMenu`, `homeRecents`, `homeSections`, `homeNative`, `screenOverlay`, `qam` (panels, state), `sidecar`, `account`, `notifications`, `logger`, `settings`, `storage`, `events`, `app`, `battery`, `files`, `locale`, `libraryTabs`, `shortcuts`, `appDetails`, `processes`, a fake library of twelve games and a few shortcuts, and simulated `host.ui` components. Play on a game's page launches it with `app.start` and `app.stop` timed as on the Deck; the main menu's Home puts a running game behind the client's pages, and Resume game brings it back. Contested slots are decided by the simulator's own priority order; ShelvesHub does not grant surface slots yet.

- **Hot swap.** Your teardown runs once. Whatever you still hold (routes, panels, cards, slots, listeners, timers) is removed and reported as a leak in the logs and the devtools. The old view is disposed: calls that change something throw `PluginViewDisposedError`.
- **Failures.** A manifest that does not fit the contract shows as Incompatible or Blocked and never runs. A boot that throws marks only that plugin Failed to start, with Retry on its page.
- **Developer mode** (on unless you pass `--strict-api`) compares only `major.minor.patch`, so a plugin declaring `>=2.0.0 <3.0.0` loads on the draft contract.
- **Updates, catalogs, uninstall.** "Update" hot-swaps to the version in `next/`. The Catalog page lists the sources from `--catalog` or added in the Sources tab; checksums are checked, signatures are shown and never verified, and a plugin installed from a package keeps its manifest and bundle only, so its Python backend does not run. Uninstall lasts for the session.
- **Your backend's processes and sockets.** A process started without declaring `process.spawn` (or outside your package with it) and a socket bound without `network.listen` show as warnings in your log; the simulator lets them run. Both capabilities read `available` here.
- **The client's own tabs** (Notifications, Friends, Quick settings, Performance, Music, Help) are drawings with made-up content. Nothing reaches a real setting. The Performance tab draws a performance overlay from the simulated `MangoHud` configuration.

### What it does not simulate

- Steam's components and gamepad input: `host.ui` is plain CSS with Steam's prop names. Focus follows the client's groups (above); outside them it goes to the nearest element in the arrow's direction. The QAM and the main window are one document here, so your CSS can reach the frame.
- Steam internals (`ui.internals`), CDP injection, self-update, really running another program (a `processes` start is a record the devtools end), and the surfaces that are `unavailable`: Home cards, Home hero, app page and launch curtain.
- Real timing, memory, power draw and the device's input stack. Measure those on the Deck.
- Where the Home's blocks, toasts and the cards column sit on the real client. The simulator's placement is an approximation.

## On a device

Install a package from a file, without a source:

```sh
shelveshub install my-plugin-1.0.0.shps.zip
```

```sh
shelveshub list
```

```sh
shelveshub logs my-plugin
```

```sh
shelveshub remove my-plugin
```

`install` asks you to confirm; `--yes` skips the question. The install shows the plugin's capabilities, privileges, surfaces and routes. Installing over a running version hot-swaps it. A source, by contrast, must be served over HTTPS with a valid certificate, or, in developer mode, from this device's loopback ([Publish](../publish.md#test-your-source)).

## Add unit tests

Any test runner works. With Vitest and jsdom, test `boot` against a small fake host:

```ts
import { expect, test, vi } from "vitest";

test("teardown removes the panel", () => {
  const remove = vi.fn();
  const host = { ui: {}, qam: { registerPanel: vi.fn(() => remove) } };
  const teardown = boot(host);
  teardown();
  teardown();
  expect(remove).toHaveBeenCalledTimes(1);
});
```

To do this, export your `boot` function from a module of its own and keep the `bootPlugin` call in `src/index.tsx`. Cover at least:

- boot registers the panel and routes you expect;
- teardown removes them, and calling it twice is harmless;
- a failing backend call falls back instead of throwing;
- settings changes from `host.settings.subscribe` reach your state, and your writes go through `host.settings.set`.

## Add the conformance kit

`@shelveshub/conformance` loads your built plugin into a reference host through a small adapter and runs these suites:

| Suite | What it checks |
|---|---|
| `lifecycle` | one mount per load, unmount exactly once, idempotent teardown, hot-swap never leaves two live instances |
| `registration` | a boot queued on `__SHELVES_PLUGINS_PENDING__` before the host exists runs once and the queue is cleared; the returned teardown runs exactly once on unload and hot-swap |
| `leaks` | timers, animation frames, event listeners and observers return to the baseline after teardown, and hot-swaps do not accumulate them |
| `neutrality` | the plugin sees no host-private globals, and its backend gets only `SHPS_PLUGIN_*` variables |
| `performance` | at most one wakeup per 30 s over 120 s with a game running; boot long tasks under 500 ms (warn) and 1.5 s (fail) |

Run it on your packaged files with the kit's plugin host:

```sh
npm install -D @shelveshub/conformance
```

```sh
npx shps-conformance run --host plugin --fixture <package folder> --out conformance-result.json
```

- The plugin host is the kit's in-memory reference host (the contract 2.0 shape) recording registrations from the host side, so your plugin carries no test code. From a test, `createPluginHost()` gives the same host.
- Implementing a host? See [Run the conformance kit against a host](../conformance.md).
- The result is a JSON file: per check `pass`, `fail`, `warn` or `skip`, plus a verdict. Exit code 1 means a check failed.

> [!NOTE]
> The `leaks` checks report `warn` ("probe saw no resources while loaded") while your plugin holds no timer, listener or observer of its own. They turn into `pass` or `fail` as soon as it does.

## From checks to a badge

The [[badge:verified]] badge comes from the same kit run by the hub's harness on real Steam builds, for **one package hash** on one OS and architecture, with the result published. It says the package passed the checks; it is not a review or an endorsement. With no published harness run for your package hash and fewer than 3 usage reports from different devices, your plugin shows as [[badge:unverified]], which is normal.

## Things the kit catches most often

- A `setInterval` started in boot and never cleared.
- `window.addEventListener` without the matching remove in teardown.
- A `MutationObserver` on the whole document, firing during games.
- Recomputing on every Steam event while a game is in the foreground.
