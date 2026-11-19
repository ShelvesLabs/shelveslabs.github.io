---
nav: Conformance kit
description: Run the SHPS conformance kit against a host you implement, and read its result.
---

# Run the conformance kit against a host

[[status:draft]]

This page is for people who implement a host. The kit, `@shelveshub/conformance`, loads fixture plugins into your host, runs its suites and writes one JSON result. If you write a plugin, see [Testing](new-plugin/testing.md) instead.

The kit never talks to a host directly. It drives a `HostUnderTest` adapter, one small interface that you implement, so the same suites run against an in-memory host, a browser over the Chrome DevTools Protocol or a container.

## Try the built-in hosts

```sh
npm install -D @shelveshub/conformance
```

```sh
npx shps-conformance run --host reference
```

```sh
npx shps-conformance run --host broken
```

`reference` passes. `broken` has planted defects and exits with 1, which shows the kit catches them. The reference host takes `--host-options` as a JSON object: `locale` (default `en-US`), `priority` (plugin ids that win surface arbitration) and `account` (the signed-in label, or `null`).

## Write an adapter

`--host` takes a built-in name, a module path or a package name. The module default-exports a factory, or exports it as `createHost`. The factory receives the parsed `--host-options` and returns a `HostUnderTest`. Every call is asynchronous and every value crosses as JSON.

```js
// conformance-host.mjs
export default function createHost(options) {
  return {
    name: "my-host",
    hostApiVersion: "2.0.0-draft.6",
    async reset({ prelude, fakeClock, deferHost }) {},
    async loadBundle(bundle) {},
    async unload(pluginId) {},
    async hotSwap(pluginId, next) {},
    async readGlobal(name) {},
    async listGlobals() {},
    async advanceTime(ms) {},
    async setGameRunning(running) {},
    async close() {},
  };
}
```

- `reset` drops every plugin and starts a fresh world. It must evaluate `prelude` (the kit's probe and its config) before your host runtime and any bundle, so the probe sees every timer, listener and observer.
- `loadBundle` evaluates `bundle.source` the way the host injects a plugin and resolves once it mounted.
- `unload` runs the plugin's unmount handlers exactly once and drops what it registered. `hotSwap` tears the old instance down before the new one mounts.
- `readGlobal`, `listGlobals`, `advanceTime` and `setGameRunning` let the kit observe the renderer, move the clock and drive your "game running" signal.

Further members are optional: `installHost`, `emitAppEvent`, `setLocale`, `setAccount`, `pressPanel`, `emitBackendEvent`, `registrations`, `backendEnv`, `bootMetrics`, `failCapability` and `loadBeside`. A check that needs a member you do not implement is skipped, never failed.

## Run it

```sh
npx shps-conformance run --host ./conformance-host.mjs --out conformance-result.json
```

`npx shps-conformance help` lists every option. The ones you will use most: `--suite <name>` to run one suite, `--fixture <name>` to pick a fixture (default `native-minimal`; also `native-peer`, `native-home`, `native-library`), `--host-options <json>` to pass an object to your factory and `--no-backend` to skip the fixture backend check.

The suites are `lifecycle`, `registration`, `surfaces`, `locale`, `qam`, `account`, `sidecar`, `home`, `appmenu`, `library`, `teardown`, `leaks`, `neutrality` and `performance`. The backend checks use `python3` when it is on `PATH`.

The exit status is the verdict: `0` when no check failed, `1` when one failed, `2` on a usage or setup error. To check a plugin of your own beside the fixtures, load it in `reset` and pass the prefixes your host must never write with `--foreign-global-prefix` and `--foreign-env-prefix`.

## Read the result

One document per run: one host, one platform and the fixtures that ran. The summary on stderr looks like this:

```
[i] host reference-host on linux-x86_64, kit 0.0.0
  PASS  lifecycle.mount-once  (mount x1)
  PASS  performance.retained-events  (received 1000 of 1200 emitted over 12 names)
[OK] 55 passed, 0 failed, 0 warned, 0 skipped of 55
```

The JSON has the same content, with each check in `checks`:

```json
{
  "format": "shps-conformance-result",
  "formatVersion": 0,
  "host": { "name": "reference-host", "hostApiVersion": "2.0.0-draft.6" },
  "platform": { "os": "linux", "arch": "x86_64", "target": "linux-x86_64" },
  "fixtures": [{ "name": "native-minimal", "version": "0.8.2", "sha256": "054b…6603" }],
  "summary": { "total": 55, "passed": 55, "failed": 0, "warned": 0, "skipped": 0 },
  "verdict": "pass",
  "checks": [
    { "id": "lifecycle.mount-once", "suite": "lifecycle", "fixture": "native-minimal",
      "status": "pass", "title": "The boot (the mount) runs exactly once per load",
      "detail": "mount x1" }
  ]
}
```

- `verdict` is `pass` when no check failed and at least one ran. `warn` and `skip` never fail a run.
- Each check has a stable `id` (`<suite>.<check>`), a `status` (`pass`, `fail`, `warn` or `skip`), a `title` that states the rule and a `detail` with the measured value or the reason for a non-pass.
- `fixtures` lists every package that ran with its version and a content `sha256`. `npx shps-conformance hash <package-dir>` computes it. A result is tied to those hashes and to `platform.target`.
- The kit's peer, Home and Library fixtures, when a scenario loaded them, follow in `fixtures` with `"role": "peer"`, `"role": "home"` or `"role": "library"`.
- A `warn` is allowed but worth a look, for example a `leaks` check that saw no resources while the plugin was loaded.

The schema is `@shelveshub/conformance/schemas/conformance-result.v0.schema.json`.
