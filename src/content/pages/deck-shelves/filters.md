---
nav: Filters, sorts and smart shelves
description: "How a Deck Shelves shelf resolves its games: sources, filter groups, conditions, sorts and limits, saved filters, QuickLayer's fields, and the smart shelves that show only when they have something to show."
---

# Filters, sorts and smart shelves

## How a shelf resolves {#resolve}

Each shelf goes through the same steps, and every step but the source is optional:

1. **Source**: a collection, a tab, a filter, a built-in list, a smart mode, the wishlist or the store.
2. **More sources**, combined as union or intersection.
3. **A child filter** that narrows the games.
4. **A filter group**: conditions that must all match, or any of them.
5. **Sort keys**, each reversible, with tiebreakers.
6. **The limit**.

A condition or sort that Deck Shelves can no longer evaluate, such as one a plugin that is not running added, leaves the shelf empty and shows as "Unavailable" in the editor until it is changed. A shelf never widens to the whole library because a part of it is missing.

## Conditions {#conditions}

Groups match all or any, nest inside each other, and any condition can be negated.

| Kind | Conditions |
|---|---|
| Library | Installed, favorites, non-Steam shortcuts, hidden games, a pending update, download state, a collection, the Steam library the game is installed in, installed size, the kind of entry (game, software, tool, demo and more) |
| Compatibility | The rating for Steam Deck, for SteamOS and for the device you are on, controller support, running natively or through a compatibility layer, Remote Play |
| Play | Played within a number of days, total playtime in a range, not played for a number of days, played once, achievements unlocked and completion |
| Store | Store tags, Steam features, genres, categories, franchise, VR support, multiplayer type, review score, release and purchase date, coming soon |
| People | Friends playing now or recently, owned by a number of your friends, borrowed through Family Sharing |
| Online | Discount and price ranges, for wishlist and store shelves |
| Your own | Your own tags on a game, the categories a tool wrote on a non-Steam shortcut, a name that contains a text or matches a pattern |

Every condition reads what the Steam client holds, or what Deck Shelves fetches when online features are on. Genres, categories and franchise have no local data, so they need online features, and on a large library the first run covers part of the games.

## Sorts {#sorts}

Name, recent play, playtime, release date, size, Metacritic, review score, discount, price and more. Each sort can be reversed and take tiebreaker keys, and with several sources each source can keep its own sort and limit.

## Saved filters {#saved-filters}

A filter can be saved under a name in the panel's Saved filters and applied to any shelf. The shelf editor saves the current one and applies a saved one, and an [alert](/deck-shelves/profiles-and-backup/#alerts) can follow a saved filter.

## QuickLayer's fields {#quicklayer}

With [QuickLayer](/quicklayer/) installed, a shelf can filter and sort by the play it records on the device: sessions, time and days played, the average and last session and battery per hour, and use "Played with QuickLayer" as a source. A game QuickLayer never recorded is unknown in those fields, not zero.

## Smart shelves {#smart-shelves}

Smart shelves fill themselves from your library and appear on the Home only when they find something; with no match there is no row at all. Among them: Quick Play, Not Started, Picks for this device, Rediscover, Best Unplayed, Interrupted, Time of Day, Daily Pick, Recently Played, Long Sessions, Roulette, Non-Steam, Spare Time, Forgotten and Like the ones you play most.

- Each has its own settings, such as the most minutes that count as a quick game or how many months make a game worth rediscovering.
- Each refreshes on its own interval, from one minute to 30 days, and can show only in some hours and days.
- A smart shelf can be edited like any shelf: its sort, extra filters and look.
- Those whose result changes between two looks, such as Roulette or Time of Day, end with a **Refresh** card.
- **Surprise Me** picks one to five smart shelves each day for you.

Hiding a smart shelf that rarely matches keeps its place in the list, to turn it back on later.
