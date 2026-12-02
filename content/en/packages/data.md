---
nav: Data
description: "@shelveslabs/data: datasets, transactions, snapshots, backups and history that a plugin keeps on the device."
---

# @shelveslabs/data

Local data for plugins. A plugin declares each dataset it keeps, with a schema version, a scope and a durability, and binds a store: memory, a key-value place it already has, or files through its backend. The library validates and migrates what it reads, writes several documents in one journaled transaction, keeps quotas and answers every failure with a code the plugin words in its own texts. It also keeps snapshots and reads and writes backup files. It knows no product: each plugin owns its schemas and its merge rules.

## Install

```sh
pnpm add @shelveslabs/data@next
```

The version is 0.1.0-beta.1. No runtime dependencies; ESM and CJS builds with their type declarations.

## First use

```ts
import { type Dataset, memoryStore, openData } from "@shelveslabs/data";

interface Settings {
  theme: string;
}

// Version 1 stored `dark` as a flag; version 2 names the theme.
const settings: Dataset<Settings> = {
  id: "settings",
  version: 2,
  scope: "device",
  durability: "essential",
  validate: (value): value is Settings =>
    typeof (value as Partial<Settings> | null)?.theme === "string",
  migrations: { 1: (value) => ({ theme: (value as { dark: boolean }).dark ? "dark" : "light" }) },
  reconcile: { merge: (_, incoming) => incoming, replace: (_, incoming) => incoming },
};

const { data } = await openData({ store: memoryStore(), product: "notes" });
data.registerDataset(settings);

await data.writeDocument(settings, { theme: "dark" });
const read = await data.readDocument(settings);
if (read.ok) console.log(read.value?.value.theme); // dark

const saved = await data.transaction((t) => {
  t.write(settings, { theme: "light" });
});
if (!saved.ok) console.log(saved.code); // for example "no-space", with `saved.params`
```

## What else is in it

- **Snapshots and backups:** restore points kept in the store, backup files as a ZIP archive or one JSON text, and an import that previews what it would change before it writes.
- **History** (`@shelveslabs/data/history`): counts, sums and extremes per account, origin, local day, metric and entity, queried over a range of days without turning a gap into zero, and merged across devices without counting twice.
- **A Python backend** (`@shelveslabs/data/backend`): for a plugin that keeps its data in files.
- **Testing** (`@shelveslabs/data/testing`): a port, a backend, a clock and a failing store in memory.

## Links

- [npm](https://www.npmjs.com/package/@shelveslabs/data)
- [Repository](https://github.com/shelveslabs/data)
- [README](https://github.com/shelveslabs/data#readme): stores and clocks, snapshots, backup files, history and the Python backend.
