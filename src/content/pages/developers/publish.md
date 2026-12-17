---
nav: Publish
description: Create, check, sign and host a catalog; what the hub verifies and what it never does.
---

# Publish without a store

A **catalog** is a static JSON file that describes plugins and points to where their packages are. A **source** is a catalog URL that a user added to ShelvesHub. No server, no API, no registration: any static file hosting works.

## Create a catalog

```json
{
  "$schema": "https://shelveslabs.github.io/shps/schemas/shps-catalog.v0.schema.json",
  "shpsCatalog": "0.1",
  "id": "io.github.me.catalog",
  "name": "My plugins",
  "maintainer": { "name": "Me", "url": "https://github.com/me" },
  "updatedAt": "2026-10-15T12:00:00Z",
  "signing": { "type": "minisign", "publicKey": "<your catalog public key>" },
  "plugins": [
    {
      "id": "io.github.me.my-plugin",
      "name": "My Plugin",
      "summary": { "en-US": "Says hello from the Quick Access Menu." },
      "repository": "https://github.com/me/my-plugin",
      "compat": "native",
      "platforms": ["any"],
      "privileges": "user",
      "publisherKey": { "type": "minisign", "publicKey": "<your package public key>" },
      "releases": { "type": "github-release", "repository": "me/my-plugin", "assetPattern": "my-plugin-*.shps.zip" }
    }
  ]
}
```

- `id` identifies the catalog. Changing it makes hubs treat it as a new source.
- Each plugin entry has exactly one of `versions` (a list you maintain, see `shps catalog entry`) or `releases` (the hub reads your GitHub releases and their `SHA256SUMS`).
- One catalog can list plugins from several authors, each with their own `publisherKey`.

## Check it

```sh
npx @shelveshub/plugin-sdk validate catalog.json
```

It validates the schema and the entry rules: unique reverse-DNS ids, HTTPS URLs only, a SHA-256 for every package, a signature whenever the plugin has a `publisherKey`, `updatedAt` present and not in the future, versions in SemVer and not repeated.

## Sign it

```sh
npx @shelveshub/plugin-sdk sign catalog.json --key catalog.key
```

Give `--key` the path of your catalog's key file, kept outside the repository.

This writes `catalog.json.minisig`. Signing is optional and recommended: when the catalog declares `signing`, the hub downloads `<url>.minisig`, verifies it, and pins the key the first time the source is added (showing its fingerprint). A later key change needs the user's confirmation.

## Host it

Put `catalog.json` and `catalog.json.minisig` on any static host. GitHub Pages works:

```text
https://me.github.io/catalog/catalog.json
```

Raise `updatedAt` on every publication: hubs ignore a catalog dated before the last one they saw. Automate it with a release workflow that updates the catalog and signs it again.

## Test your source

The hub accepts a source over HTTPS with a certificate that chains to a public root, and a self-signed certificate is refused. In developer mode it also takes a source on the device's own loopback over plain HTTP (`127.0.0.1`, `localhost` or `[::1]`), so you can serve your catalog from the device before you publish it. Check the catalog with `validate` before you host it. To try a package on a device before it has a public address, install the file directly:

```sh
shelveshub install my-plugin-1.0.0.shps.zip
```

`shelveshub remove`, `logs` and `list` complete the local loop ([Testing](/developers/new-plugin/testing/#on-a-device)).

## Share it

Users add a source by URL, QR code or link:

```text
shelveshub://add-source?url=https%3A%2F%2Fme.github.io%2Fcatalog%2Fcatalog.json
```

URL-encode the catalog address in the `url` parameter.

## What the hub verifies

In this order, before anything runs:

1. The catalog passes the schema and its signature, and `updatedAt` did not go backwards.
2. The entry fits the user's platform, channel and host contract version (`host.apiRange`).
3. The package is downloaded from the author's URL into a staging folder where nothing executes.
4. The SHA-256 matches, and the publisher signature matches the key pinned at the first install.
5. The zip is extracted with protection against path traversal, symbolic links and oversized files.
6. The **manifest inside the package** matches the catalog entry (`id`, `version`, `compat`, `privileges`). Any mismatch: the install is refused.
7. The user confirms, seeing the source, author, compatibility level, capabilities, privileges and surface conflicts.
8. The plugin is activated and health-checked. A failure rolls back automatically.

A catalog can never grant privileges, change capabilities or "verify" a plugin. The package manifest is the authority, for every source, including the factory one.

## What the hub never does

- **No hosting.** Neither ShelvesHub nor Shelves Labs hosts, mirrors or redistributes third-party packages. The download cache stays on the user's device.
- **No submissions or approvals.** There is no queue to enter and no one to approve you.
- **No ranking.** No global "most popular" list, reviews, stars, paid placement or ads. Sources show in the user's order, plugins in each catalog's order.
- **No accounts.** Adding sources, installing and updating need no sign-in.
- **No telemetry.** No install counts are sent anywhere.
- **No remote removal.** Removing a source never uninstalls plugins; they show as "origin unavailable".

The normative text is [the "Sources, not Store" policy](https://shelveslabs.github.io/shps/spec/00-no-store-policy.md) and [spec chapter 01](https://shelveslabs.github.io/shps/spec/01-sources-and-catalogs.md).
