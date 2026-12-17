---
nav: Sessions and history
description: How QuickLayer turns raw play events into sessions, measures effective time, and keeps a bounded local history.
---

# Sessions and local history

QuickLayer keeps a short log of raw play events and turns it into sessions. Everything on this page is plain logic that does not depend on where QuickLayer runs.

## Events

Capture emits signals; the engine stamps each one with a sequence number, the capture run (one per plugin boot), the wall clock and a monotonic clock.

| Signal | Meaning |
|---|---|
| `app.start` / `app.stop` | A game started or stopped. `snapshot: true` means it was already running when capture started, so its real start is unknown. |
| `idle` | `active`, `idle` or `unknown`. Idle detection is never treated as exact. |
| `focus` | `focused`, `background` or `unknown`. Not used when reading the Steam client, because the signal is ambiguous. |
| `suspend` / `resume` | The device went to sleep or woke up. |
| `clock.jump` | The source knows the wall clock changed. |
| `checkpoint` | A sign of life written while a game runs (default every 5 minutes). |
| `battery` | The battery level and whether it charges, read when a game starts or stops, at each checkpoint and at each resume. |
| `run.stop` | The plugin unloaded cleanly. |

## Effective time

Each step between two events uses the wall clock when it agrees with the monotonic clock (within 2 minutes), and the monotonic clock when it does not. After a `suspend`, a longer wall gap is real (the monotonic clock stops during sleep). The client may report a `resume` without the `suspend`, so a wall gap ahead of the monotonic one is real too when a `resume` follows within 2 minutes: the part the monotonic clock missed counts as sleep. Across runs, a negative wall step counts as zero. Each step depends only on its two events and the next `resume`, so dropping old events never changes later durations.

## Rules

| Rule | Default |
|---|---|
| Launches with less active time are dropped | 5 minutes (declared setting) |
| A stop and a start of the same game within this gap are one session | 2 minutes |
| Active time is capped (and flagged) at | 12 hours |
| A sleep at least this long ends the session; the game continues in a new, `resumed` session | 2 hours |
| After a crash or restart, a session continues when its game is seen again within | 10 minutes |
| A background period counts as an interruption from | 2 minutes |

Idle time counts as play, and as uncertain, for its first 10 minutes, since a scene or a menu followed without touching the controls is play too; past that it is excluded from active time. Time with an unknown idle state, in the background, or across a recovery gap counts as active but also as uncertain; the cards then say "about".

A session open when a run ended waits for its game to come back. If it does not come back within the recovery gap, the session ends at the last sign of life, marked as recovered with an uncertain end.

## Battery

A session with two or more battery samples has a reading: a charge when any sample was charging or the level rose, a discharge otherwise, with the first and last levels. Samples taken while the device sleeps do not count. With fewer than two samples, or on a device that does not report the battery, the session has no reading.

## Storage

The history is kept on the device, in the plugin's own folder. Each part has a bound:

| Part | Content | Bound |
|---|---|---|
| Metadata | schema version, next sequence, run counter, overflow counter | small |
| Raw events | raw events still needed | 2,000 events; 48 hours; finished sessions' events are dropped 6 hours after they end |
| Sessions | finished session records | 2,000 (20,000 when kept a year or everything); retention 7, 30 (default) or 90 days, a year or everything |
| Daily totals | older sessions folded into one record per account, game, device and day | 730 days, or as long as the sessions when that is longer, under the quota |
| Preferences | the pause choice | small |

The whole history has a **1 MB quota**, 4 MB when sessions are kept a year or everything. Above it, finished sessions older than a week, then older than two days, then all of them, are folded into daily aggregates (sessions, active time, longest session and continuity per game and day, which is everything the ranker reads); only when that is not enough are the oldest daily aggregates deleted. Sessions above the 2,000 cap are folded the same way instead of being dropped. Sessions whose raw events are still kept are never folded.

- **Compaction** runs at boot and after every stop. It never cuts the raw log inside a session.
- **Purge** deletes `raw`, `sessions` and `daily`; it keeps the pause choice and the run counter.
- **Schema migration**: data from an older schema goes through registered migrations; when no path exists, the history resets and says so. Data from a newer version is never overwritten: the store goes read-only.
- **Pause** stops the capture source and records nothing until resumed.
