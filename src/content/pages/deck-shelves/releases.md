---
nav: What's new
description: "What each Deck Shelves 3.5 release changes for the people who use it, what to know when updating from 3.4, and how to go back."
---

# What's new in Deck Shelves

The releases of the 3.5 line, newest first, with what you will notice. The full list of changes is on each version's page in the [releases](https://github.com/santojon/Deck-Shelves/releases).

## 3.5.2 {#v3-5-2}

24 December 2026

- **Card shortcuts work again.** A button combination, a stick's click or a key set to hide, highlight or launch the game with the focus does it again, and a press that completes a combination runs only that action. The back buttons (L4, L5, R4 and R5) still do nothing.
- **Manual order stays.** Saving a shelf in the editor keeps its order and the list of a shelf in manual order. An order already lost does not come back on its own: a restore point from before brings it back.
- **Edits over a profile a trigger holds stay.** What you change while a trigger keeps a profile on is still there after the second restart. A change an earlier version already put back has to be made once more.
- **Sync keeps every shelf.** A shelf saved without a date is no longer dropped, and a damaged or unreadable synced copy no longer stops a device or gets written over.
- **Full backup where the home folder is a symbolic link**, as on some Linux distributions. Pictures save there too.
- **Play history** keeps a shelf's changes in order on a device short of space, and no longer empties the oldest month when it lives in Steam's own storage.
- **Back to View more and Refresh.** Closing search or the shelf menu opened from the card at the end of a shelf returns to that card.
- **The Rewind at the Light level.** Settings → Statistics shows your Rewinds at Light too, so past years open after 6 January.

## 3.5.1 {#v3-5-1}

23 December 2026

- **Recently played keeps up.** A game you just played moves up in the shelves sorted by last played as soon as you are back on the Home. It used to wait for a Steam restart.
- **Back to where you were in each shelf.** Moving up or down to a shelf returns to the last game you were on in it.
- **Online shelves end where they should.** A shelf that joins only wishlist and store games no longer ends with a "View more" that opens your library.
- **A smaller download.** The package is over a quarter smaller, with the same texts in every language.

## 3.5.0 {#v3-5-0}

22 December 2026

The first stable version of the line. [What changes in 3.5](/deck-shelves/#what-changes-in-35) has the tour; these are the parts with most to try:

- **Play history, statistics and suggestions**, built and kept on the device. See [Your play](/deck-shelves/profiles-and-backup/#play).
- **Deck Shelves Rewind**, the story of your year, once a year, on one day between 15 and 23 December. See [the Rewind](/deck-shelves/profiles-and-backup/#rewind).
- **Alerts** when a game enters a shelf or a saved filter. See [Alerts](/deck-shelves/profiles-and-backup/#alerts).
- **Sharing a shelf** as a short code. See [Sharing a shelf](/deck-shelves/profiles-and-backup/#sharing).
- **QuickLayer's fields** in filters and sorts. See [QuickLayer's fields](/deck-shelves/filters/#quicklayer).
- **Search** at the top of the panel, of Settings and of the guide, by name, in your language and in English.
- **Three interface levels** in one choice: Light, Normal and Advanced.
- **Safe Mode you can leave on the spot**, with a recovery that works even without the Home. See [Troubleshooting](/deck-shelves/troubleshooting/#safe-mode).
- **Steam's own controls** in the panel, the settings and the dialogs, so they follow your theme.

Some shelves may look different after the update, because 3.5 corrects how they were filled:

- A filter shelf with no condition shows your whole library, where it used to stay empty.
- Discount and price filters leave out games with no known price.
- "New" looks at when the game entered your library, so a recent update no longer makes a game look new.
- "Sort: descending" with no sort chosen changes nothing.
- A random order stays the same for the time chosen in **Shuffle again**, also after a restart.

## Updating from 3.4 {#from-3-4}

- **Check your Steam client.** 3.5 needs a client build that runs its interface as ES modules. On an earlier build, keep 3.4.2.
- **Your settings come along by themselves.** The first start brings your shelves, smart shelves, saved filters, profiles, snapshots, statistics, pinned games, queue and tags, with each Steam account's own. Nothing of 3.4 is changed or removed.
- **Sync stops between the two lines.** A device on 3.4 and one on 3.5 no longer keep each other in step. Update both.
- **Plugins that extend Deck Shelves need an update too.** What they add stops working until they move to version 5 of the API. The shelves that use them keep their settings, and work again once the plugin is updated.

From a 2.x version, export your settings to a file there first. In 3.5, choose the Advanced interface level, import the file under Snapshots in Settings → Advanced tools, and restore it.

## Going back to 3.4 {#back-to-3-4}

Installing 3.4 again shows your settings as they were on the day you updated; what you changed in 3.5 is not there. If you then return to 3.5, it opens as you left it, and **Import from Deck Shelves 3.x** in Settings → Data & Backup brings over what you changed in 3.4 meanwhile, only when you ask. A snapshot is taken first.
