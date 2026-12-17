---
nav: Overview
description: QuickLayer, a passive memory of what you play: the cards beside the Quick Access Menu, sessions, a bounded local history, statistics and fields for Deck Shelves.
---

# QuickLayer

A passive memory of what you play on the Steam gaming UI: a few small cards next to the Quick Access Menu that summarize what you have been playing lately (recency, recurrence, session length, interruptions). No manual tagging, no input capture, no telemetry.

The [screenshots](screenshots.md) show its screens with what each does.

> [!NOTE]
> QuickLayer 0.1.0 is out, on the [releases page](https://github.com/santojon/QuickLayer/releases/latest). It needs a Steam client build that runs its interface as ES modules.

## What it does

- **Cards beside the Quick Access Menu.** The stacked layout sits against the menu; the list and the grid take the whole area beside it. Each card is a focus point: selecting it opens its game in the statistics, and its options button opens a menu to see it in QuickLayer, open the game's page, play it or hide it from the cards. When something widens the menu, they step aside until it narrows again.
- **Three layouts, up to six cards each**: stacked against the menu (the default); a centered list on a transparent background with thin lines between the items; or a centered grid of up to 2, 3, 4 or 6 blocks with a big picture and the text beside or below it, in one row for one to three cards and two rows for four to six. From four cards, the stack and the list are dense, with one-line reasons. With thin evidence there are fewer cards.
- **Art from your library**: your custom artwork, the client's local cache or Steam's image CDN. The small icon shows in the stack and the list, the portrait capsule in the grid; without art, an icon for the kind of card (current session, recently, a streak this week, picked up again). Icons can be turned off.
- **Capture on its own**: game starts and stops, sleep and idle come from what the Steam client reports; nothing is tagged by hand.
- **The game running now** takes the first card ("42 min so far · 3rd session this week"); the others go to the games that matter most this week, each with a reason drawn only from its evidence ("Played 3 times this week · about 2.5 h in total").
- **Quiet when unsure**: with thin evidence the cards stay empty and one dim note says so.
- **Local and bounded**: a short raw log for crash recovery, compacted into session records, kept for 7, 30 or 90 days, a year or everything. Pause and delete from the plugin's Quick Access panel.
- **Battery per session**: on a device with a battery, each session says how much it used, or that the device was charging. QuickLayer reads the level when a game starts and stops, at each sign of life and after a sleep, never on a timer of its own.
- **A statistics page**: play time, sessions and games per period or chosen range, from the plugin's Quick Access panel. Each game lists its sessions with their source, device, account and battery use, and you can correct a session's time. Daily totals are kept for two years, longer than the session detail.
- **Each session keeps its account**: the Steam account signed in when it was played. With more than one account's play on the device, the panel and the statistics show this account or all of them.
- **Your history as a file**: the panel exports the history to a file you choose and imports one back, on this device or another. Importing the same file twice adds nothing.
- **A full backup and restore points**: **Back up everything** saves the whole history with the settings to a `.slvault` file, and **Restore a backup** shows what it holds first. A restore point is saved before each import, restore and delete, and you can make your own.
- **Notifications**: a long session, a low battery, a session's end and a failed save can show as the client's own notifications, each turned on by you.
- **Sections in the client's tabs**: with native integrations on, the client's Performance tab can show the running game with its session and today's time, and its Quick Settings tab a switch to pause capture, each turned on by you.
- **Updates and a tab of its own**: QuickLayer can check its releases for a newer version, on the beta channel too if you choose it, and can show its panel in a tab of its own in the Quick Access menu.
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
| Cards | Cards' look: native or clean | native |
| Notifications | A session's length, a low battery, a session's end and a failed save | off |
| History | Keep history for 7, 30 or 90 days, a year or everything | 30 days |
| History | Ignore launches shorter than a number of minutes (1 to 30) | 5 |
| Native integrations | A section in the Performance tab, a section in Quick Settings | off |
| Additional features | Check for updates | on |
| Additional features | Beta channel | off |
| Additional features | Own tab (experimental) | off |

The panel also shows the status of capture and of the cards, where the history is saved and its size, and its actions: pause capture, export and import history, back up and restore, restore points and delete history. A game hidden from the cards is listed at the end of the Cards section, with a button to bring it back.

## Export and import

**Export history** saves one JSON file, named `quicklayer-history-<date>.json`, in a folder you pick under your home folder. It holds every finished session and every daily total with its game, times, account, source and battery use, and nothing else: no setting, and nothing from Steam's own totals.

**Import history** opens a file you pick and adds what the history does not have yet. It reads QuickLayer's own export only. Each session carries an id that names the device it was played on, so a file imported twice, or a file brought back to the device it came from, adds nothing. Sessions from another device read "Another device" in a game's detail and count in the totals. When QuickLayer cannot tell whether an entry is already counted, it leaves the entry out.

## Privacy

Everything stays on the device, in the plugin's own folder, and there is no analytics of any kind. Besides game art the client has not cached, from Steam's image servers, the only request is the update check, which reads the public list of QuickLayer's releases, sends nothing about you or your play, and turns off with **Check for updates**. An export goes only to the file you choose. Deleting the history removes every event and session, imported ones too.
