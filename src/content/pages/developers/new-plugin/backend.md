---
nav: Backend
description: Add an optional Python backend process with RPC and events.
---

# Backend (optional)

Most plugins never need a backend. Add one for what the Steam context cannot do: files outside your settings, network services without browser limits, or tools shipped with your package. The [`first-backend`](https://github.com/shelveslabs/examples/tree/main/plugins/first-backend) example is the smallest one, a button that asks a Python backend; the [full example](https://github.com/shelveslabs/examples/tree/main/plugins/full-plugin) has a complete backend with tests.

## Add it

1. Create `backend/main.py`:

   ```python
   class Plugin:
       def get_greeting(self, name: str = ""):
           return {"message": f"Hello, {name}!" if name else "Hello!"}

       def _main(self):
           pass  # runs at each start, before the first call

       def _unload(self):
           pass  # runs at each stop: end your own tasks and close files here
   ```

2. Declare it in `shps.json`:

   ```json
   "backend": {
     "entry": "backend/main.py",
     "runtime": "python3",
     "methods": ["get_greeting"]
   }
   ```

3. Pack the folder with the rest: `npm run package` builds the zip with the backend entry the manifest names; add `--include backend` to `shps pack` for the other files in that folder.

- `runtime`: `python3` (run by the hub's embedded Python) or `native` (an executable in your package). Each hub pins one embedded Python version; the manifest declares no Python version.
- `methods` is the **RPC allowlist**. The hub rejects any call to a method that is not listed. Names cannot start with `_`, so private helpers are never exposed.
- `start` says when the hub starts the backend: for your first call (`call`, the default) or with your plugin (`activation`). See [When it starts](#when-it-starts).
- `shps pack` adds the `backend.rpc` capability when it finds a `host.rpc.call` in your code. If the backend only exists on some platforms, set `backend.platforms` and mark `backend.rpc` as `optional`.

Use the standard library only (Python 3.11 or newer) to stay portable to every platform the hub supports.

Methods and hooks can be plain functions or coroutines. Write `async def` only where you await something: a backend with a coroutine, or one that imports `asyncio`, keeps an event loop and uses more memory while it waits.

## Call it

```ts
const reply = await host.rpc.call<{ message?: string }>("get_greeting", { name });
```

The named object becomes keyword arguments: this runs `get_greeting(name=...)`. Handle failure: on a platform without your backend, while it restarts, or on a timeout, the call rejects. Fall back to a built-in value and log a warning.

## When it starts

```json
"backend": {
  "entry": "backend/main.py",
  "runtime": "python3",
  "methods": ["get_greeting"],
  "start": "activation"
}
```

- **`call`** is the default, and what most backends want. The hub starts the backend for your first call and may stop it while it is idle: ShelvesHub stops it 120 s after its last call ended and starts a new process for the next one. While it is stopped your plugin's page shows the backend as "idle", which is not a failure, and no process uses memory for a plugin nobody is using.
- Keep nothing in memory that must outlive a stop. Write it to your settings or runtime folder, or read it again in `_main`, which runs at every start (`_unload` runs at every stop). The first call after a stop takes a little longer, and the start counts toward that call's timeout.
- **`activation`** starts the backend when your plugin is activated and keeps it running until teardown. Use it for a backend that works without being called: one that watches something, runs scheduled work, or emits events on its own. A backend on `call` emits events only while it runs.
- `call` needs calls. A manifest that does not request `backend.rpc` gets its backend started at activation whatever `start` says, and `shps validate` warns about a `call` written there.

## How a backend runs

- Each plugin backend is **its own process**, started by the hub, as the user. A plugin that declares system privileges runs its backend only through privileged mode's separate helper.
- It gets its own folders and nothing from other plugins.
- A request or a reply is at most 1 MiB; pass larger data through your plugin's folders.
- A call that takes too long fails with a clear timeout error; it is not a crash. After 3 timeouts in a row the backend shows as "degraded" in your plugin's side panel, with a manual "Restart backend" action.
- A crash is the process dying. The hub never restarts a backend by itself: an exited backend starts again at your next call. After 3 crashes in 300 s the backend is marked `failed` and the calls are refused, while the plugin stays active. The user's Retry restarts the backend and resets the count. A stop for idleness is not a crash and counts toward nothing.
- On teardown the backend's standard input closes, which asks it to stop; one still running 5 s later is killed.

## The environment

| Variable | Meaning |
|---|---|
| `SHPS_PLUGIN_ID` | your plugin id |
| `SHPS_PLUGIN_SETTINGS_DIR` | where to keep settings |
| `SHPS_PLUGIN_RUNTIME_DIR` | caches and runtime data |
| `SHPS_PLUGIN_LOG_DIR` | your log files |

Write logs to stderr or to your log folder; the hub shows them per plugin. Never print to stdout: it carries the RPC stream.

## Events from the backend

With the `backend.events` capability, the backend pushes events to the frontend on a **dedicated per-plugin channel**, separate from RPC, in order. Listen on your view:

```ts
const off = host.events.subscribe("progress", (percent) => setProgress(percent));
// in teardown:
off();
```

- On the backend side, each event is one JSON line on the channel the host passes in `SHPS_PLUGIN_EVENT_FD` (a named pipe on Windows): `{"type":"event","plugin":"<id>","event":"progress","args":[42]}`. In the simulator, `import shps_dev` and call `shps_dev.emit("progress", 42)`.
- Events sent before anyone subscribes are kept per event name (up to 100 events or 30 seconds, 1,000 in total per plugin) and delivered on the first subscription; older ones are dropped and logged once.

## Run it in the simulator

```sh
npm run dev -- --python
```

With pnpm, `pnpm dev --python`. `--python` runs your `backend.entry` and routes RPC to it. The interpreter is the one in `SHPS_PYTHON`, else `python3`, `python` or `py -3`, and the simulator refuses one below 3.11. The [`first-backend`](https://github.com/shelveslabs/examples/tree/main/plugins/first-backend) example is a plugin with one button that asks a Python backend for the free disk space, with its tests; copy it as a start. Without Python, a JS mock at `dev/mock-backend.js` can answer the same methods during UI work.

The simulator starts the backend when `start` says, the mock included. With `call` it shows "idle" until your first call and stops the backend 120 s after the last one, on the simulator's own clock, so you can speed the clock up or stop the backend from the devtools instead of waiting. Then call it again and check that nothing you needed was only in memory. [Testing](/developers/new-plugin/testing/#your-backend) has the steps.

## Binaries and network

- Executables your backend starts must be inside the signed package and listed in `binaries[]` with their platforms and SHA-256 (capability `process.spawn`).
- Listening on a local port needs `network.listen` (loopback only).
- Never open your own Chrome DevTools Protocol connection to Steam: use the host's `cdp.inject` capability.
