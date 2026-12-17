---
nav: Capture
description: How QuickLayer learns about game starts, stops, sleep and idle, and the wakeup budget it keeps.
---

# Capture

QuickLayer records play from what the Steam client reports; you tag nothing and it reads no input. Capture is a port the engine declares: a source starts and gives back a handle that removes everything it holds. A source never touches storage or the cards.

## What is read

| Client report | What QuickLayer takes from it |
|---|---|
| A game starts or stops | `app.start` or `app.stop`, at the time the client gives; a start the client does not date is marked as uncertain |
| The device sleeps or wakes | `suspend` and `resume` |
| The user becomes idle or active again | `idle`, with `idle`, `active` or `unknown` |
| A game already running when capture starts | `app.start` dated by the client's own start time, or marked uncertain when it has none |

When the client reports none of these, the panel says capture is not available rather than recording sessions it cannot stand behind.

## Budget

Capture is event-driven: work happens when the client reports something. The engine owns a single timer, the checkpoint, armed only while a game runs: one wakeup every 5 minutes by default, never closer than one minute.

When more than one copy of QuickLayer runs in the same client, only one records play. The panel of the other says "Recorded by another QuickLayer" and shows that copy's history.
