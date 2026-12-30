---
title: "Raid summary and records"
description: "The Raid summary window after a win or loss, personal records for solo and party, duel win rate, /dr top, the board of tops on the temple and the First Steps block."
keywords: [tier, runestone, raid summary, records, dr top, records board, win rate, raids completed, leaderboard, first steps, fastest raid, deepest level, activity]
---

Since 0.13.0 the game remembers how far you got and how fast you cleared the raid. You can see it all in a window, with a command and on the board in the temple.

## Raid summary

A second and a half after you return to the island, the **“Raid summary”** window opens. It appears after leaving with a reward, after a defeat and after a full victory. There is no window after leaving with the “Home” button (no reward) or after an interrupted raid.

In the window:

- the result (“Raid cleared!”, “Died on 2-3” or “Left after 1-4”) and a line about a record, if you set one;
- kills, deaths and damage dealt;
- how many elites, mini-bosses and bosses were killed and how many raid coins you earned;
- the best gun of the raid: name, damage and kills;
- the island reward: coins and resources, plus the boss head for a full raid.

The depth and time of the raid are in the window’s header. At the bottom are the buttons **Records**, **Home**, **Again** (in front of the portal stand) and the tablet.

## Records

The game keeps separate records for **solo and parties of two, three and four**, so solo players don’t compete with teams. For each party size it stores:

- the deepest level (for example, “2-3” or “3-4”);
- the fastest time to kill the 1-4 boss;
- the fastest full raid;
- the most kills in one raid;
- the number of full raids.

In the window every record is its own row: an **icon**, the name with the value and, under them, a note about the **server record**: for example “Server: 4-2, Kira” (who holds it) or a green “Your server record” if it’s yours. If nobody has set the record yet, it says “Server: nobody yet”. The fastest full raid and the kill record are also shown in the **Profile**, your own and other players’, on the “Raids” tab ([Tablet](/wiki/island/tablet)).

### Tiers in records

Since 0.17.0 a result set on a [Runestone](/wiki/run/skryzhal) tier carries a mark, for example `[V]`. A normal raid has none.

- **Time:** a higher tier always ranks higher, and only then the faster time. 13 minutes on I ranks above 10 minutes on a normal raid.
- **Depth:** depth first, then tier (on the tablet and in `/dr top`; the board above the temple does it the other way round).
- **Kills:** only the number counts.

Time is counted from the start of the timer in the first room, 1-1, to the boss kill. The starting bar is not included, but the time in the bars between rooms is, so don’t linger at the bartender.

Records open on the tablet: the **“Quests”** button (the “Activity” window), the **“Records”** tab. At the top are the “Solo / x2 / x3 / x4” buttons, below them your results in rows: four records of the chosen party size and a fifth row, **“Duel win rate”**. You can also open them with the “Records” button in the summary and with the `/dr records` command. Records started from zero in 0.13.0: old five-level raids don’t count.

A raid in which even one [gift from TikTok LIVE](/wiki/start/tiktok-live), a mob for likes or a supply for a follow fired isn’t written into the tablet records or `/dr top`. The board above the temple does count such raids.

### Duel win rate

The win rate is your wins divided by the sum of wins and losses in [duels](/wiki/island/duels). Draws don’t count.

- You see your own win rate as soon as you have at least one win or loss.
- A player gets into the top (on the board and in “the best on the server”) after playing at least 10 duels.
- The fifth row of “Records” shows your win rate and the best one on the server with the name, the same on every party-size button.
- It’s also in the profile, on the “Duels” tab, your own and other players’ ([Tablet](/wiki/island/tablet)).

## Top players

The `/dr top [1-4]` command shows two top-ten lists in chat: the deepest level and the fastest full raid for the chosen party size: `/dr top 1` is solo, `/dr top 3` is a party of three. Without a number it shows all party sizes together.

On the island, the **“Server records”** board hangs **above the temple entrance, on the outside** (since 0.13.1 you can see it before going in, not from inside). It has three tops of three players. Raids with TikTok gifts count here.

| Top on the board | What counts |
|---|---|
| Deepest stage | solo only: the higher [tier](/wiki/run/skryzhal) first, then the last room cleared, so 1-4 on II ranks above 3-4 on I. With a tie, the better result on a lower tier ranks higher, then the faster full raid |
| Raids completed | how many times 3-4 was cleared: any tier, solo, party and streams. With equal numbers, whoever reached it first ranks higher |
| Duel win rate | the best win rate among those who played at least 10 duels |

And when someone clears the full raid for the first time or beats a server record, chat announces it to everyone online.

## First Steps

While you’re new, the right panel on your island has a **“First Steps”** block of five steps:

1. Open the Loadout Stand.
2. Step into portal 1.
3. Buy a gun in the raid shop.
4. Clear 1-4, that is, kill the first big boss.
5. Start upgrading the stand to the second level.

A step counts once, and completing a later one automatically closes the earlier ones. If you were already playing before the update, your progress comes from your history. The block disappears after the fifth step and isn’t shown during a raid. Besides it, once in a lifetime you get hints in the middle of the screen: at your first broken heart and at your first “Leave / Continue” choice.

More about the raid itself: [The 3-level raid](/wiki/run/raid).
