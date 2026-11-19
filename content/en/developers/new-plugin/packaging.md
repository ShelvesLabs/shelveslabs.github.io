---
nav: Packaging and signing
description: Build a reproducible .shps.zip, list it in SHA256SUMS and sign it with minisign.
---

# Packaging and signing

A SHPS package is a zip file with `shps.json` at its root. The SDK's `shps pack` builds it the same way every time, and `minisign` proves it came from you. A zip built by hand with the layout of [spec chapter 05](https://shelveslabs.github.io/shps/spec/05-manifest.md) and a `SHA256SUMS` file next to it is just as valid.

## Pack

```sh
npm run build
```

```sh
npm run package
```

With pnpm, `pnpm build` and `pnpm package`. `package` runs `shps pack`, which writes to `shps-dist/` by default; run `npx @shelveshub/plugin-sdk pack --help` for the options, such as `--include <path>` to add a folder and `--out <dir>`.

This writes, in `shps-dist/`:

| File | What it is |
|---|---|
| `<slug>-<version>.shps.zip` | the package. The slug is the last segment of your id: `io.github.me.my-plugin` version 1.0.0 gives `my-plugin-1.0.0.shps.zip` |
| `shps.json` | a copy of the manifest, next to the zip |
| `SHA256SUMS` | the SHA-256 of the zip and of `shps.json`, one line per file |

What goes in the zip: `shps.json`, every file the manifest references (frontend entry, backend entry, icon, binaries), each `--include` path, your `LICENSE` and, when you wrote it, `THIRD_PARTY_NOTICES.md` ([Licenses](../licensing.md)).

`shps pack` refuses:

- a manifest with errors (it runs `shps validate` first);
- absolute paths, `..` segments and symbolic links;
- packages over 64 MiB (change with `--max-size`).

Packing the same files twice gives the same SHA-256: entries are sorted, timestamps fixed and permissions normalized. For byte-identical zips across Node.js versions, add `--no-compress`.

In the template, the `package` script runs `shps pack` through `npx`; with the SDK pinned as a dev dependency, that is the pinned version.

## Capabilities are inferred {#capabilities-are-inferred}

When your `shps.json` is the short authoring form, `shps pack` completes it before writing the package:

- it fills the defaults (`version` from `package.json`, `compat`, `privileges`, `host.apiRange`, `platforms`);
- it scans your bundle and manifest for the host features you use and lists the capabilities it found;
- it asks you to confirm them; in CI, pass `--yes` (without a terminal and without `--yes`, it refuses and prints the list);
- it writes the **complete** manifest into the zip and next to it.

The packaged manifest is what hosts read and what users confirm at install. If the scan finds something you only use when available, declare that capability `optional` in your `shps.json` yourself.

## Sign

Create a key pair **once**, outside your repository:

```sh
minisign -G -p my-plugin.pub -s my-plugin.key
```

Run it in a folder outside your repository, and keep `my-plugin.key` there.

Then sign the package and the sums file:

```sh
npx @shelveshub/plugin-sdk sign shps-dist/my-plugin-1.0.0.shps.zip --key my-plugin.key
```

```sh
npx @shelveshub/plugin-sdk sign shps-dist/SHA256SUMS --key my-plugin.key
```

Give `--key` the path of the key file.

Each command writes a `.minisig` file next to its input. `shps sign` calls the `minisign` binary; it never reads or stores your key.

> [!WARNING]
> Never commit the secret key. Keep it outside the repository or in a CI secret, add `*.key` to `.gitignore`, and publish only the public key. Users pin your public key on the first install; a new key later requires them to confirm the change.

## Check before you release

```sh
npx @shelveshub/plugin-sdk sums verify shps-dist
```

```sh
npm run check
```

The exit status says whether the check passed; `npx @shelveshub/plugin-sdk --help` lists the codes.
