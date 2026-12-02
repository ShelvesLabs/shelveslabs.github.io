---
nav: Languages
description: Show your plugin in the client's language with the locale capability, your own catalogs and manifest texts in several languages.
---

# Languages

The host tells your plugin which language the Steam client uses; your plugin ships its own texts and applies them. The host never loads a plugin's texts, and `@shelveslabs/ui` has no texts of its own.

## Read the client's language

```ts
const tag = host.locale?.current() ?? "en-US"; // BCP 47, canonical case: "en-US", "pt-BR", "zh-Hant-TW"
const off = host.locale?.onChange((next) => applyCatalog(next));
// teardown: off?.();
```

- `locale` is a fact the host reports, the same for every plugin. Do not request it in `shps.json`: the schema refuses it.
- Where the host cannot read the client's language, `locale` is `unavailable`, `host.locale` is absent, and your plugin shows English. The host never guesses a tag.
- The tag is the client's own: the host never adds a region or swaps one language for another. Match it to your catalogs yourself: the exact tag, then the same language, then English.

## Ship your catalogs

- Keep one catalog per language in your bundle, with English as the fallback.
- List those languages in `locales` in `shps.json`, as BCP 47 tags in canonical case:

```json
"locales": ["en-US", "pt-BR"]
```

## Texts in the manifest

Every text the host shows from your manifest (the description, setting labels, descriptions and option labels, the reason of a route wrap) is a plain string or a map from language to string. Include `en-US`: it is the fallback.

```json
{ "id": "units", "type": "select", "default": "metric",
  "label": { "en-US": "Units", "pt-BR": "Unidades" },
  "options": [{ "value": "metric", "label": { "en-US": "Metric", "pt-BR": "Métrico" } }] }
```

The host draws these in the client's language. When you draw your declared settings yourself, pass the tag to `@shelveslabs/ui` (`<ShDeclaredSettings … locale={host.locale?.current()} />`); it resolves each text the same way: the exact tag, the same language, then English.

## Try it in the simulator

```sh
npm run dev -- --locale pt-BR
```

With pnpm, `pnpm dev --locale pt-BR`. The simulated client then reports `pt-BR`. Without `--locale`, it starts in your browser's language. The toolbar's **Language** switch changes the simulator and the client together; the devtools' **Client language** changes only the client, to try one language in the tool and another in the client. Either fires your `onChange` listener live, and a listener left behind at teardown is reported as a leak.
