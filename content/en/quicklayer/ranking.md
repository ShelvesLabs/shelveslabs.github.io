---
nav: Ranking
description: How QuickLayer scores games from their sessions and chooses the cards, with the words of each card drawn only from its evidence.
---

# Ranking

The ranker turns finished and running sessions into at most six cards. Every layout shows up to six: the stack and the list show them all (dense from four on), and the grid shows the first ones its size allows (2, 3, 4 or 6). It is pure and fully deterministic: the same sessions always give the same cards, and the words of each card are built only from that card's evidence.

## Aggregates (per game, last 30 days)

Sessions and calendar days in 7 and 30 days, active time with a daily cap of 4 hours, the longest session, the last time played, and continuity: sessions in the last 7 days that came back within 2 days of the previous one, after a long sleep, or after a quick restart.

## Score

| Part | Weight | Value |
|---|---|---|
| Recency | 40% | halves every 3 days since the last session |
| Repeat days | 30% | 70% days in 7 (full at 4) + 30% days in 30 (full at 12) |
| Duration | 20% | capped active time in 7 days (full at 6 hours) |
| Continuity | 10% | continued sessions in 7 days (full at 3) |

The weights are a starting proposal, not a measured result. They are configurable and normalized.

## Thresholds

A game is shown only when its score is at least 0.3 and the evidence is enough: two sessions with 30 minutes in total in 30 days, or one session of an hour. Otherwise the place stays empty. With no card at all, the overlay shows one dim note instead of invented context.

## Cards

1. A running game takes the first card (declared setting "Show the game running now"). Its text is the time so far, "about" when the idle state or the start is uncertain, and the session's place in the week ("3rd session this week").
2. The other places go to the highest scores. A game is never shown twice, also not under two ids with the same name, and a game hidden from the cards is never shown, running or not.
3. Each explanation is built only from the card's evidence: "Played 3 times this week · about 2.5 h in total", "Played yesterday · about 1.5 h this week".
