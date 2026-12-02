---
nav: QuickLayer core
description: "@shelveslabs/quicklayer-core: QuickLayer's sessions, history, cards and statistics, shared by its editions."
---

# @shelveslabs/quicklayer-core

The core of [QuickLayer](../quicklayer/index.md), a passive memory of what you have been playing: play sessions built from app events, a bounded history kept on the device with export and import, a ranking of the games that matter this week with the reason for each card, and the summaries of a statistics page. An edition puts it on a platform by binding the ports and drawing the views; the core does not know where it runs.

## Install

```sh
pnpm add @shelveslabs/quicklayer-core@next
```

The version is 0.1.0-beta.1. It depends on `@shelveslabs/data`, which keeps the history. React, `@shelveslabs/ui` and `@deck-shelves/api` are optional peer dependencies, read only by the entries that draw views or talk to Deck Shelves.

## First use

The testing entry runs the engine on a scripted week of fictional games, with no platform at all:

```ts
import { createEngine, explain, memoryKeyValue } from "@shelveslabs/quicklayer-core";
import {
  createSyntheticSource,
  manualTime,
  SCENARIOS,
  seedHistory,
} from "@shelveslabs/quicklayer-core/testing";

const time = manualTime();
const week = SCENARIOS["week-of-play"];
const engine = createEngine({
  kv: memoryKeyValue(),
  storage: "memory",
  source: createSyntheticSource(week, time),
  clock: time.clock,
  scheduler: time.scheduler,
  beforeCapture: (history, now) => seedHistory(history, week, now),
});

await engine.start();
console.log(engine.rankNow().cards.map((card) => explain(card.evidence, card.place)));
// ["42 min so far", "Played 4 times this week · about 4.5 h in total", ...]
await engine.dispose();
```

## Entries

| Entry | What it holds |
|---|---|
| `@shelveslabs/quicklayer-core` | The domain, the engine, the ports and their system and in-memory implementations |
| `@shelveslabs/quicklayer-core/testing` | Scripted scenarios, a manual clock and random event streams |
| `@shelveslabs/quicklayer-core/presentation` | The cards, the statistics page, the panel's pieces and the declared settings |
| `@shelveslabs/quicklayer-core/deck-shelves` | The habits as Deck Shelves fields, and the play history over a period |

## Links

- [npm](https://www.npmjs.com/package/@shelveslabs/quicklayer-core)
- [Repository](https://github.com/shelveslabs/quicklayer-core)
- [README](https://github.com/shelveslabs/quicklayer-core#readme): the ports, the Deck Shelves fields and the history queries.
