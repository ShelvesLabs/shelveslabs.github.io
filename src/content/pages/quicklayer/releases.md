---
nav: What's new
description: "What each QuickLayer release changes for the people who use it."
---

# What's new in QuickLayer

The releases so far, newest first, with what you will notice. Each version's package is on its page in the [releases](https://github.com/santojon/QuickLayer/releases), and the panel can tell you when a newer one is out.

## 0.2.5 {#v0-2-5}

24 December 2026

- **A game left open for days keeps its play.** With a game open for more than two days, sleep included, the time since the last long sleep is no longer lost when the game closes or QuickLayer starts again. Sleep still does not count, and one sitting counts up to 12 hours.
- **Sessions keep their account** when Steam has been running for more than two days, instead of showing for every account on the Deck.
- **Weeks with the same game open.** Sessions of far more than 80 hours are kept now. The same game open for months, or for weeks with many pauses, can still lose hours; closing the game now and then avoids it.
- **Sessions land on the right day.** New ones keep the hours you played them. One already saved on the wrong day stays there.
- **What was already lost does not come back.** That play was never saved, so no backup or restore point has it. If a session is too short and you know how long you played, correct its time by hand.

## 0.2.4 {#v0-2-4}

23 December 2026

- **Backups come back whole.** Restoring one keeps each session as it was recorded: its idle time, interruptions and battery use, how it ended and when you corrected it. Sessions stay sessions for as long as **Keep history for** says.
- **Restore from anywhere the panel opens.** The question about what to bring back waits for you once the file is picked.
- **The history file carries the same detail.** Files from earlier versions are still read, without the detail they never had.

### If you deleted your history and restored a backup with 0.2.3 {#after-a-0-2-3-restore}

That restore left out part of each session's detail. To bring it back:

1. Check **Keep history for**, then **Back up everything**.
2. Under **Restore points**, use the automatic point from just before you deleted the history. If that point is gone, **Delete history** and restore the old backup.
3. Restore the backup you made in the first step.

A game that was running when the older copy was made can come back cut short, and a time you corrected since goes back to what was recorded.

## 0.2.3 {#v0-2-3}

22 December 2026

- **A picture on each notification**: the game's icon with the kind of notice at its corner, or the kind's icon alone when there is no game.
- **Art you set shows at once.** A picture you set for a game in Steam reaches the cards as soon as Steam saves it.
- **Safer files.** Reading and writing files, and the download of an update, check more before they touch anything.

## 0.2.2 {#v0-2-2}

20 December 2026

- **Steam's own rows and buttons** in the panel, which follow the client's colours and your theme.

## 0.2.1 {#v0-2-1}

19 December 2026

- **Download an update from its notice.** The package goes to Downloads, and the notice says where.
- **Battery per hour counts only time off power**, leaving out the part of a session spent charging.

## 0.2.0 {#v0-2-0}

18 December 2026

- **Capture is one switch** in the History section, to pause and resume.
- **The version** shows at the end of the panel, and a mark on the panel's icon says when a newer one is out.

## 0.1.0 {#v0-1-0}

17 December 2026

The first release: play sessions recorded on their own, the cards beside the Quick Access menu in three layouts, the statistics page, a local history with export, import and backups, the sections in the client's own tabs, and the fields Deck Shelves 3.5 can filter and sort by.

## Updating {#updating}

Your history and settings stay on the device through an update. To be safe, **Back up everything** in the panel writes both to one file first, and [Export and import](/quicklayer/#export-and-import) says what each file holds.
