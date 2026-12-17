---
nav: Checklist
description: Everything to verify before releasing a new native plugin.
---

# Checklist: new plugin

## Identity

- [ ] `id` is reverse DNS, under a domain or repository you control, and will never change.
- [ ] The release tag matches the `version` in `package.json` (and in `shps.json`, if you set it there).
- [ ] `host.apiRange` is the default contract range, or `">=2.0.0 <3.0.0"` written out. A range written with `^`, `~`, a hyphen or a wildcard is an error in `shps validate` and `shps pack`: write comparators over full versions.

## Manifest

- [ ] `npm run check` passes with no errors (`npx @shelveshub/plugin-sdk validate --strict` for no warnings).
- [ ] The capabilities `shps pack` inferred match what you use; the ones you only use when available are declared `optional` and feature-detected.
- [ ] Every surface you occupy is listed in `surfaces`, including slots you hold only at times; every wrapped route in `routes.wrap`.
- [ ] Experimental capabilities are `optional` and feature-detected, or you accept the "uses experimental features" notice.
- [ ] Every preference is a declared setting, written with `host.settings.set`; with `settings.panel: "plugin"`, your panel draws every declared field with its marker.
- [ ] `locales` lists the languages you ship; manifest texts have an `en-US` value, and the plugin shows English without `locale`.
- [ ] `platforms` lists only what you tested; backend and binaries narrow it when needed ([Platforms](/developers/new-plugin/platforms/)).
- [ ] `privileges` is `user`.

## Runtime

- [ ] `bootPlugin(PLUGIN_ID, boot)` with the manifest id.
- [ ] Teardown undoes everything, is safe on a half-finished boot, and never throws.
- [ ] A slot claim denied with `taken` is handled: the plugin waits through `surfaces.subscribe` or draws nothing.
- [ ] No timers or observers running while a game is in the foreground.
- [ ] Unit tests cover boot, teardown twice and backend failure.
- [ ] The plugin runs, reloads and tears down cleanly in the simulator (`npm run dev`), with the "game running" toggle on.
- [ ] If you added the conformance kit: no check reports `fail`.

## Backend (if any)

- [ ] Every public method is in `backend.methods`; nothing private is listed.
- [ ] Nothing is printed to stdout.
- [ ] Data stays in `SHPS_PLUGIN_SETTINGS_DIR`, `SHPS_PLUGIN_RUNTIME_DIR` and `SHPS_PLUGIN_LOG_DIR`.
- [ ] Shipped executables are listed in `binaries[]` with their SHA-256.

## Release

- [ ] `<slug>-<version>.shps.zip`, `SHA256SUMS`, both `.minisig` files and `shps.json` are attached to the release.
- [ ] The secret key is not in the repository.
- [ ] Your catalog passes `shps validate catalog.json`, is signed, and its `updatedAt` moved forward.
