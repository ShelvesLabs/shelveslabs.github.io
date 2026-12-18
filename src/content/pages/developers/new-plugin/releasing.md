---
nav: Releasing and being found
description: Publish a GitHub release, describe it in a catalog, and share the catalog link.
---

# Releasing and being found

ShelvesHub has no store. Users find your plugin through a **source**: a catalog file that you (or anyone) host. You publish the files; the hub downloads them from you.

## 1. Publish the release

Create a release in your repository, tagged with the version (for example `v1.0.0`), and attach everything from `shps-dist/`:

- `my-plugin-1.0.0.shps.zip` and `my-plugin-1.0.0.shps.zip.minisig`
- `SHA256SUMS` and `SHA256SUMS.minisig`
- `shps.json`

Use the same version in `shps.json`, `package.json` and the tag.

The template has no CI on purpose. To automate releases, write a workflow in your repository that runs on a `v<version>` tag and does what you would do by hand:

1. install and build (`npm ci`, then `npm run build`);
2. run your tests and, if you added it, the conformance kit ([Testing](/developers/new-plugin/testing/));
3. pack with `npx @shelveshub/plugin-sdk pack . --include dist --out shps-dist --yes` (`--yes` confirms the inferred manifest without a terminal);
4. sign the zip and `SHA256SUMS` with `npx @shelveshub/plugin-sdk sign <file> --key <key file>`, writing the key from a repository secret (`MINISIGN_SECRET_KEY`, and `MINISIGN_PASSWORD` for an encrypted key) to a temporary file first;
5. create the release for the tag and attach the five files listed above.

Pin the SDK as a dev dependency so that the workflow packs with the same version you use locally ([Project layout](/developers/new-plugin/project-layout/)). Which licenses your plugin and its dependencies may carry is your call; [Licenses](/developers/licensing/) shows how `shps notices` lists what your bundle embeds.

## 2. Describe it for a catalog

```sh
npx @shelveshub/plugin-sdk catalog entry shps-dist/my-plugin-1.0.0.shps.zip --url-base https://github.com/me/my-plugin/releases/download/v1.0.0 > version.json
```

This prints one `versions[]` item into `version.json`: version, channel (`beta` for prereleases), host range and the package URL, SHA-256, size and signature URL.

## 3. Put it in your own catalog

Either paste `version.json` into the `versions` list of your plugin entry, or let the hub read your releases directly:

```json
"releases": {
  "type": "github-release",
  "repository": "me/my-plugin",
  "assetPattern": "my-plugin-*.shps.zip"
}
```

With `releases`, the hub reads `SHA256SUMS` (and `SHA256SUMS.minisig` when you declare a `publisherKey`) from each release, so you only publish releases and never edit the catalog for a new version.

The full catalog walkthrough, including signing and hosting, is in [Publish](/developers/publish/).

## 4. Share the link

Users add your catalog in ShelvesHub's Sources screen, by URL, QR code or a link:

```text
shelveshub://add-source?url=https%3A%2F%2Fme.github.io%2Fcatalog%2Fcatalog.json
```

## About the factory source

ShelvesHub ships with one preconfigured source, the [Shelves Labs catalog](https://shelveslabs.github.io/catalog/). It lists **only plugins maintained by the Shelves Labs family**, so it is not the place to submit a plugin; there is nowhere to submit one. Every other source, including yours, has the same install powers. A community list of known sources may live outside the app, editable by pull request, with no recommendation badges.

## Updates

- Raise the version, release, and update your catalog (or let `releases` pick it up).
- Hubs ignore a catalog whose `updatedAt` is older than the last one they saw, so always move it forward.
- If the new version fails its health check, the hub restores the previous version on its own. The hub's command line goes back by hand too: `shelveshub rollback <id>` returns a plugin to its previous version, through the running service.
- The hub verifies each update with the publisher key it pinned at the first install.
