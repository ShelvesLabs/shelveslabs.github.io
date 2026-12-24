---
nav: Troubleshooting
description: "What to do when a Deck Shelves shelf does not show, when Safe Mode turns on, when another copy is active, and how to report a problem."
---

# Troubleshooting Deck Shelves

Most problems show as a notice at the top of the panel, with what to do next.

## A shelf is not on the Home {#missing-shelf}

- Check **Enabled** at the top of the panel.
- The shelf may be hidden, or its rules may keep it off for now: the editor's **Auto** tab has them.
- A smart shelf shows only while games match it.
- A shelf whose condition or sort says "Unavailable" in the editor stays empty until you change it, or until the plugin that added it runs again.

## "Home shelves disabled" {#home-shelves-disabled}

A shelf failed to load, so Deck Shelves took its shelves off the Home. You can still create and edit them. **Retry** puts them back, and **Export shelves and clear data** saves them to a file first.

## "Safe mode is on" {#safe-mode}

The Home did not finish loading on some of the last starts, so Deck Shelves keeps its shelves off it. Steam's own Home still works. **Leave safe mode** brings your shelves back at once, with no restart.

If it keeps coming back, the notice has three more actions, which keep your settings: **Export everything first**, then **Clear start records** and **Clear every cache**. The same three are under **Recovery**, at the end of System information in Settings → Advanced tools, which the Advanced interface level shows.

To go back to a saved copy of your settings instead, use **Recovery** in Settings → Data & Backup.

## "Another copy of Deck Shelves is active" {#another-copy}

Two installs of the plugin are on, and the other one acts: changes made in this one are not saved. Remove one of them.

## Prices, genres or the wishlist are missing {#missing-data}

They need **Online Features**, which are off until you turn them on. With **Offline mode** on, in Additional features, nothing is fetched. Genres, categories and franchise are read from the store, and on a large library the first run covers part of the games.

## After a Steam update {#steam-update}

Deck Shelves works inside Steam's own interface, which Valve can change at any time. If something looks wrong right after an update, check for a newer version of the plugin first.

## Report a problem {#report}

**Report a problem** opens a report in your browser with the plugin's version, your device and, if you allow it, its hardware. Nothing is sent until you review and submit it. You can also open an [issue](https://github.com/santojon/Deck-Shelves/issues) yourself.
