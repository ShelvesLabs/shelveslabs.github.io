---
nav: Shelves and the editor
description: "Where a Deck Shelves shelf's games come from, the templates and setup packs, the shelf editor's tabs, decoration cards, per-shelf control and the rules for when a shelf shows."
---

# Shelves and the editor

A shelf is a row of game cards on the Home, filled from the source you choose. Deck Shelves draws it under the client's own rows, and the client's Home keeps working around it.

## Sources {#sources}

| Source | What fills the shelf |
|---|---|
| Collection | The games of one of your Steam collections |
| Library tab | The games of a library tab, including tabs other plugins create |
| Filter | The games your conditions pick (see [Filters, sorts and smart shelves](/deck-shelves/filters/)) |
| Built-in list | Pinned games, play history, queues or dynamic collections |
| Smart mode | The same modes the smart shelves use |
| Wishlist or store | With online features on, your wishlist or a Steam store list |

A shelf can take more sources with **Add source**. **Union** shows games from any of them, **Intersection** only those in all, and **source order** shows one source after the other, each with its own sort and game limit.

## Templates and setup packs {#templates}

**Add shelf** starts blank or from a template: 15 standard presets, such as Favorites, Installed Games, Most Played, Recently Added, Never Played or Verified on this device, and 4 online ones, such as wishlisted games on sale. Setup packs add a whole starting set of shelves at once and can be undone. Nothing is saved until you press Save.

## The editor {#editor}

Edit a shelf from its `⋯` menu in the panel or in Settings → Shelves, or from a card's menu on the Home. The editor has a live preview of the row and one tab per part of the shelf.

| Tab | What it sets |
|---|---|
| Source | The title, where the games come from, more sources, the sort, the limit and how often the shelf refreshes |
| Filters | For a filter source: the conditions and groups that pick the games |
| Extra | For a collection or tab source: more conditions that narrow its games |
| Online | For the wishlist and the store: price and discount ranges, and "Exclude owned games" |
| Visual | Background art, logos, card size and layout, and which games are highlighted |
| Display | Badges, the status line, game names, the title and the cards at the end of the row; removing duplicate names and excluding games |
| Decoration | Fixed cards inside the row: a label, an image, a link or an empty gap, each in the slot you focused in the preview |
| Auto | Rules for when the shelf shows, moves to the top of the Home or collapses to its title |

Smart shelves have a **Smart filters** tab in place of Filters, with the settings of their mode and the hours and days they show.

## Per-shelf control {#per-shelf}

- Up to 50 cards in a shelf. A game you hide from a shelf is replaced by the next one, so the count holds.
- Duplicates by exact name can be collapsed into one card.
- **Add to shelf** is in every game's menu, on the plugin's shelves and in the Steam library, and lists the shelves that are not full and do not have the game yet.
- Each look option can be set for one shelf or, from the panel's Global Visual, for every shelf at once. "Per shelf" leaves it to each shelf.

## Rules {#rules}

A rule reads the device or the moment: the day of the week, the weekend, the time of day, the game in play or the last one played, charging, being offline, a controller, headphones or an external display connected, the device, the input mode, the screen's resolution or an ultrawide screen, and a busy CPU. Rules combine with **Match all rules**, or one match is enough when it is off.

A shelf's rules decide whether it shows, whether it is pinned to the top of the Home and whether it collapses to its title while they hold. They are checked again when something happens on the device, not on a timer. Profiles take the same rules as triggers (see [Profiles, backups and your play](/deck-shelves/profiles-and-backup/)).
