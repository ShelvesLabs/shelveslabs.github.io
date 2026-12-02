---
nav: Deck Shelves 3.5 beta
description: What changes for people who use Deck Shelves 3.5: the Rewind shelf, compatibility marks, sections in the client's Quick Access tabs and history data.
---

# Deck Shelves 3.5 beta

Deck Shelves 3.5 is a new line of the plugin that puts your own shelves on the Steam Home screen. This page tells what changes for the people who use it.

> [!NOTE]
> The 3.5 beta comes out when the Steam client build with ES modules reaches the stable channel. There is no date for it. Until then, 3.4.2 is the release to use.

## What you will notice

- **A Rewind shelf for the year at the top.** Deck Shelves Rewind looks back at your year of play, built from the history Deck Shelves keeps on your device, and its shelf stands at the top of your shelves.
- **Compatibility marks like the client's.** Cards show how the game is rated for your device, in the form the Steam client uses for its own marks.
- **Sections in the client's Quick Access tabs.** Deck Shelves and the integrations that work with it add sections at the top of Quick Settings and after the last notification, shown only while the panel is on that tab. A tab the client does not offer gets no section, and its rows stay in the plugin's own panel.
- **History data.** Deck Shelves keeps your play and shelf history on the device, in files of its own, and backups and restore points carry it. A plugin can ask Deck Shelves about a period of that history through the new API.

## What stays

Your shelves, profiles, filters and settings carry over from 3.4.2, and the screens you know keep their place. The 3.5 line may fix small oversights of 3.4.2 on the way; the release notes say where.

## For plugin authors

Deck Shelves 3.5 runs the API 5 contract. A plugin written for API 4 needs a small change to keep working; see [Migrating the API from 4 to 5](../packages/migrating-api-4-to-5.md). The packages behind the line are listed in [Packages](../packages/index.md).
