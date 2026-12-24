---
nav: Keep a plugin's data
description: "A guide to @shelveslabs/data: declare datasets, pick a store, change the schema safely, take restore points, export and import a backup, keep a history by day and test failures."
---

# Keep a plugin's data

Settings are easy to save and easy to lose: a schema changes, the disk fills, the device turns off halfway through a write. This guide keeps a small plugin's data with [`@shelveslabs/data`](/packages/data/), from the first setting to a backup file.

## Declare a dataset {#dataset}

A dataset is one kind of thing you keep. Its declaration says how to recognise a good value, whose it is and what losing it would mean.

```ts
import type { Dataset } from "@shelveslabs/data";

export interface Settings {
  theme: "dark" | "light";
}

const isSettings = (value: unknown): value is Settings =>
  ["dark", "light"].includes((value as Settings | null)?.theme ?? "");

export const settings: Dataset<Settings> = {
  id: "settings",
  version: 1,
  scope: "device",
  durability: "essential",
  validate: isSettings,
  reconcile: { merge: (_, incoming) => incoming, replace: (_, incoming) => incoming },
};
```

- **`scope`**: `account` for one Steam account's values, `device` for the device's, `product` for the same on every device.
- **`durability`**: `essential` goes into every backup, `cache` and `transient` never leave the device, and `secret` leaves only when you ask for it by id.
- **`reconcile`**: what to keep when an import brings a value you already have.

## Pick a store {#store}

| Store | For |
|---|---|
| `keyValueStore(port, namespace)` | A key-value place the plugin already has |
| `openBackend(call)`, then `store(folder)` | A plugin with a Python backend, which keeps files |
| `memoryStore()` | Tests and previews; nothing outlives the process |

`localStorage` becomes a port in a few lines:

```ts
import { type KeyValuePort, keyValueStore, openData } from "@shelveslabs/data";

const port: KeyValuePort = {
  kind: "persistent",
  read: (key) => JSON.parse(localStorage.getItem(key) ?? "null") ?? undefined,
  write: (key, value) => localStorage.setItem(key, JSON.stringify(value)),
  remove: (key) => localStorage.removeItem(key),
};

export const { data, recovery } = await openData({
  store: keyValueStore(port, "my-plugin"),
  product: "my-plugin",
});
```

`openData` finishes or undoes a write that was cut short before it answers, and `recovery` says which. Then call `data.registerDataset(settings)` for each dataset.

## Read, write and handle failure {#outcomes}

No call throws because the disk is full. Each answers an outcome: `ok` with a value, or a `code` you put into your own words.

```ts
import type { Data, Dataset } from "@shelveslabs/data";

export async function setTheme(data: Data, settings: Dataset<{ theme: string }>, theme: string) {
  const written = await data.writeDocument(settings, { theme });
  if (written.ok) return "Saved";
  return written.code === "no-space" ? "The disk is full" : "The theme could not be saved";
}
```

To change several documents together, use `data.transaction`. All of it lands, or none.

## Change the schema {#migrations}

Raise `version` and add the step from the old one. A stored value is migrated as it is read, and so is one from an old backup.

```ts
import type { Dataset } from "@shelveslabs/data";

interface Settings {
  theme: "dark" | "light";
}

export const settings: Dataset<Settings> = {
  id: "settings",
  version: 2,
  scope: "device",
  durability: "essential",
  validate: (value): value is Settings => typeof (value as Settings | null)?.theme === "string",
  // Version 1 stored a flag.
  migrations: { 1: (value) => ({ theme: (value as { dark: boolean }).dark ? "dark" : "light" }) },
  reconcile: { merge: (_, incoming) => incoming, replace: (_, incoming) => incoming },
};
```

Data written by a newer version of your plugin is read as far as it validates and never overwritten, so going back a version loses nothing.

## Restore points and backups {#backups}

```ts
import type { Data } from "@shelveslabs/data";

export async function backUp(data: Data) {
  const file = await data.exportBackup({ container: "archive" });
  return file.ok ? file.value : undefined; // the file's bytes, already read back and verified
}

export async function bringBack(data: Data, file: Uint8Array) {
  const preview = await data.previewImport(file);
  if (!preview.ok) return preview.code; // for example "wrong-product"
  console.log(preview.value.datasets); // what it adds, replaces, keeps and removes
  const report = await data.importBackup(file);
  return report.ok ? "Imported" : report.code;
}
```

Show the preview before you import. A restore point is taken first, and the import stops when it cannot be. `data.snapshots.create("manual")` takes one for the user, which stays until it is removed; of the automatic ones, the five newest stay.

## A history by day {#history}

For counts and totals over time, use `@shelveslabs/data/history` rather than a growing list of your own.

```ts
import type { Data } from "@shelveslabs/data";
import { historyDataset, queryRange, recordWriter } from "@shelveslabs/data/history";

export const usage = historyDataset({ id: "usage" });

export async function countAndRead(data: Data, device: string) {
  data.registerDataset(usage);
  const writer = recordWriter(data, usage, { origin: { device, epoch: 1 } });
  writer.record({ metric: "opened", kind: "count", value: 1 });
  await writer.flush();

  const range = { from: "2026-12-01", to: "2027-01-01" }; // the last day is not included
  const opened = await queryRange(data, usage, { range, metrics: ["opened"] });
  return opened.ok ? opened.value : [];
}
```

Each answer carries a `status`. `partial` and `unknown` mean the plugin was not recording for some or all of the range, which is not the same as zero. Tell the writer which days it was recording with `writer.cover(range)`.

## Test what goes wrong {#testing}

`@shelveslabs/data/testing` has a store that fails when you say so:

```ts
import { memoryStore, openData } from "@shelveslabs/data";
import { faultyStore } from "@shelveslabs/data/testing";

const faults = faultyStore(memoryStore());
export const { data } = await openData({ store: faults.store, product: "my-plugin" });

faults.failWrites("no-space"); // every write fails from here on
faults.heal(); // and works again
```

## Next {#next}

- [Every type and function of the package](/packages/data/reference/), read from the published version.
- [The README](https://github.com/shelveslabs/data#readme), for the Python backend and remote images.
