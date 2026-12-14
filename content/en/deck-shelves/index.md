---
nav: Deck Shelves 3.5 beta
description: What changes for people who use Deck Shelves 3.5: the Rewind, alerts, the side column, a section in Quick Settings, compatibility marks, play history and QuickLayer's fields.
---

# Deck Shelves 3.5 beta

Deck Shelves 3.5 is a new line of the plugin that puts your own shelves on the Steam Home screen. This page tells what changes for the people who use it, and the [screenshots](screenshots.md) show every screen with what it does.

> [!NOTE]
> Deck Shelves 3.5.0-beta.1 is a pre-release, on its page in the [releases](https://github.com/santojon/Deck-Shelves/releases/tag/v3.5.0-beta.1). It needs a Steam client build that runs its interface as ES modules; on an earlier build, keep 3.4.2.

## What you will notice

- **Deck Shelves Rewind.** Once a year Deck Shelves tells the story of your year of play, built on your device from its play history. From the day it comes out until 6 January, a card at the top of the Home, right below the search field, leads to it. **Create a shelf** turns the year's games into a shelf of their own.
- **Alerts.** An alert follows a shelf or a saved filter and tells you when a game enters it, such as a wishlist game going on sale or a new install that fits a shelf.
- **A side column.** A row of the plugin's Quick Access panel opens a column beside the menu with the panel's sections and rows, each with an eye that shows or hides it in the panel.
- **A section in Quick Settings.** With native integrations on, Deck Shelves asks before it adds a section at the top of the client's Quick Settings tab, with the active profile and automatic switching. It shows only while the panel is on that tab.
- **Compatibility marks like the client's.** Cards show how the game is rated for your device, in the form the Steam client uses for its own marks.
- **Play history and statistics.** Deck Shelves keeps your play and shelf history on the device, in files of its own, and backups and restore points carry it. The Statistics tab compares the last two weeks with the week before, and a plugin can ask Deck Shelves about a period of that history through the new API. The history can be turned off in Settings → Data & Backup.
- **QuickLayer's fields.** With [QuickLayer](../quicklayer/index.md) installed, shelves can filter and sort games by the play it records.

## What stays

Your shelves, profiles, filters and settings carry over from 3.4.2, and the screens you know keep their place. The 3.5 line may fix small oversights of 3.4.2 on the way; the release notes say where.

## For plugin authors

Deck Shelves 3.5 runs the API 5 contract. A plugin written for API 4 needs a small change to keep working; see [Migrating the API from 4 to 5](../packages/migrating-api-4-to-5.md). The packages behind the line are listed in [Packages](../packages/index.md).
