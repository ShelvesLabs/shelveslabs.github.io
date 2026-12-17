---
nav: Platforms
description: Declare where your plugin runs, avoid Linux-only assumptions and narrow the backend instead of the whole plugin.
---

# Platforms

The tools for authors, the template, the SDK and the simulator, have been run on macOS. The other systems are not tested yet, so this guide states only the manifest's rules, not what runs where. Decide where your plugin really works, and say so in `shps.json`.

## Declare platforms

`platforms` in `shps.json` uses one vocabulary everywhere: `linux-x86_64`, `linux-aarch64`, `windows-x86_64`, `windows-aarch64`, `macos-universal`, `macos-x86_64`, `macos-aarch64`, or `any`.

- `any` means nothing in the package is platform-specific: a frontend only, or a pure-Python backend that uses no OS-specific path.
- When you leave `platforms` out, `shps pack` uses every desktop platform, or Linux only, with a warning, when the plugin ships native code (`binaries[]` or a `native` backend). Set it yourself once you know.
- The hub never installs a package on a platform it does not list.
- Catalogs carry the same list, and the hub **filters by the user's platform** before downloading. Entries for other platforms are hidden behind "Show plugins for other platforms".

## What usually breaks off Linux

| Pattern | Fix |
|---|---|
| Hard-coded paths such as `/home/deck/...` | keep your files in `SHPS_PLUGIN_SETTINGS_DIR`, `SHPS_PLUGIN_RUNTIME_DIR` and `SHPS_PLUGIN_LOG_DIR` ([Backend](/developers/new-plugin/backend/#the-environment)) |
| Linux-only executables | ship one per OS, list each in `binaries[]` with its platforms and SHA-256, and pick the right one at runtime |
| `sh`, `tar`, `systemctl`, `/sys` or `/proc` | use Python's standard library, or limit `platforms` to Linux |
| Steam paths such as `~/.local/share/Steam` | resolve the Steam folder per OS |

The hub runs `python3` backends with its embedded Python, so a backend that only uses the standard library has no reason to depend on the operating system.

## Narrow the backend instead of the plugin

If only part of your plugin is Linux-only, keep the frontend everywhere and narrow the backend:

```json
"platforms": ["linux-x86_64", "windows-x86_64", "macos-universal"],
"capabilities": { "backend.rpc": "optional" },
"backend": { "entry": "backend/main.py", "runtime": "python3", "methods": ["scan"], "platforms": ["linux-x86_64"] }
```

- `backend.platforms` narrows only the backend. The plugin still installs where the backend is missing, so `backend.rpc` must be `optional`.
- Hide the Linux-only controls when the backend is not there: on other platforms, a call to it rejects ([Backend](/developers/new-plugin/backend/#call-it)).

## Test where you claim

List only platforms you have actually run; for now that may be a single one. Users trust the filter; a plugin that installs and then fails is worse than one that is hidden.
