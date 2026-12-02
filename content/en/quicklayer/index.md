---
nav: Overview
description: QuickLayer, a passive memory of what you play: the cards beside the Quick Access Menu, sessions, a bounded local history, statistics and fields for Deck Shelves.
---

# QuickLayer

A passive memory of what you play on the Steam gaming UI: a few small, read-only cards next to the Quick Access Menu that summarize what you have been playing lately (recency, recurrence, session length, interruptions). No manual tagging, no input capture, no telemetry.

> [!NOTE]
> QuickLayer has not been released yet. These pages describe how it is designed to work, and the details may still change.

## What it does

- **Cards beside the Quick Access Menu.** The stacked layout sits against the menu; the list and the grid take the whole area beside it. The cards never take gamepad focus, never capture input and start no timers while shown. When something widens the menu, they step aside until it narrows again.
- **Three layouts, up to six cards each**: stacked against the menu (the default); a centered list on a transparent background with thin lines between the items; or a centered grid of up to 2, 3, 4 or 6 blocks with a big picture and the text beside or below it, in one row for one to three cards and two rows for four to six. From four cards, the stack and the list are dense, with one-line reasons. With thin evidence there are fewer cards.
- **Art from your library**: your custom artwork, the client's local cache or Steam's image CDN. The small icon shows in the stack and the list, the portrait capsule in the grid; without art, an icon for the kind of card (current session, recently, a streak this week, picked up again). Icons can be turned off.
- **Capture on its own**: game starts and stops, sleep and idle come from what the Steam client reports; nothing is tagged by hand.
- **The game running now** takes the first card ("42 min so far · 3rd session this week"); the others go to the games that matter most this week, each with a reason drawn only from its evidence ("Played 3 times this week · about 2.5 h in total").
- **Quiet when unsure**: with thin evidence the cards stay empty and one dim note says so.
- **Local and bounded**: a short raw log for crash recovery, compacted into session records, kept for 7, 30 or 90 days. Pause and delete from the plugin's Quick Access panel.
- **Battery per session**: on a device with a battery, each session says how much it used, or that the device was charging. QuickLayer reads the level when a game starts and stops, at each sign of life and after a sleep, never on a timer of its own.
- **A statistics page**: play time, sessions and games per period or chosen range, from the plugin's Quick Access panel. Each game lists its sessions with their source, device, account and battery use, and you can correct a session's time. Daily totals are kept for two years, longer than the session detail.
- **Your history as a file**: the panel exports the history to a file you choose and imports one back, on this device or another. Importing the same file twice adds nothing.
- **In the client's language**: English and Brazilian Portuguese, in the cards, the panel and the setting labels.
- **Fields for Deck Shelves**: with Deck Shelves 3.5 or later, its shelves can filter and sort games by what QuickLayer recorded (sessions, time played, days played, the average session, the last session, the battery used per hour), and Deck Shelves can ask for your play over any period. A game QuickLayer never recorded is unknown in those fields, not zero.

## How it works

::: cards
- [Sessions and local history](sessions.md): The play events, how effective time is measured, the rules that turn events into sessions, and the bounded local history.
- [Ranking](ranking.md): The aggregates, the score, the thresholds and how the cards are chosen and explained.
- [Capture](capture.md): What the Steam client reports, how it becomes play events and the wakeup budget.
:::

## Settings

The settings are in the plugin's Quick Access panel. The layout choice sits at the end of the CARDS title.

| Section | Setting | Default |
|---|---|---|
| Cards | Layout: stacked beside the menu, centered list or centered grid | stacked |
| Cards | Grid size, in the grid only: at most 2, 3, 4 or 6 blocks | 4 |
| Cards | Text in the grid, in the grid only: below or beside the picture | below |
| Cards | Show icons | on |
| Cards | Show the game running now | on |
| History | Keep history for 7, 30 or 90 days | 30 days |
| History | Ignore launches shorter than a number of minutes (1 to 30) | 5 |

The panel also shows the status of capture and of the cards, where the history is saved and that every Steam account shares one history, and its actions: pause capture, export history, import history and delete history. 

## Export and import

**Export history** saves one JSON file, named `quicklayer-history-<date>.json` unless you change it, in the place you pick. It holds every finished session and every daily total with its game, times, account, source and battery use, and nothing else: no setting, and nothing from Steam's own totals.

**Import history** opens a file you pick and adds what the history does not have yet. It reads QuickLayer's own export only. Each session carries an id that names the device it was played on, so a file imported twice, or a file brought back to the device it came from, adds nothing. Sessions from another device read "Another device" in a game's detail and count in the totals. When QuickLayer cannot tell whether an entry is already counted, it leaves the entry out.

## Privacy

Everything stays on the device, in the plugin's own folder on the device. Nothing is sent anywhere, and there is no analytics of any kind. An export goes only to the file you choose. Deleting the history removes every event and session, imported ones too.
