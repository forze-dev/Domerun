---
title: "Raid summary and records"
description: "The Raid summary window after a win or loss, personal records for solo and party, /dr top, the records board in the temple and the First Steps block."
keywords: [tier, runestone, raid summary, records, dr top, records board, leaderboard, first steps, fastest raid, deepest level, activity]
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

In the window every record is its own row: an **icon**, the name with the value and, under them, a note about the **server record**: for example “Server: 4-2, Kira” (who holds it) or a green “Your server record” if it’s yours. If nobody has set the record yet, it says “Server: nobody yet”. The same rows are shown on the “Records” tab of the **Profile**, your own and other players’ ([Tablet](/wiki/island/tablet)).

### Tiers in records

Since 0.17.0 a result set on a [Runestone](/wiki/run/skryzhal) tier carries a mark, for example `[V]`. A normal raid has none.

- **Time:** a higher tier always ranks higher, and only then the faster time. 13 minutes on I ranks above 10 minutes on a normal raid.
- **Depth:** depth first, then tier.
- **Kills:** only the number counts.

Time is counted from the start of the timer in the first room, 1-1, to the boss kill. The starting bar is not included, but the time in the bars between rooms is, so don’t linger at the bartender.

Records open on the tablet: the **“Quests”** button (the “Activity” window), the **“Records”** tab, or the **“Profile”** button, “Records” tab. At the top are four party-size buttons, below them your results in rows. You can also open them with the “Records” button in the summary and with the `/dr records` command. Records started from zero in 0.13.0: old five-level raids don’t count.

A raid in which even one [gift from TikTok LIVE](/wiki/start/tiktok-live) fired, or in which the streamer got supplies for likes, isn’t written into the records.

## Top players

The `/dr top [1-4]` command shows two top-ten lists in chat: the deepest level and the fastest full raid for the chosen party size: `/dr top 1` is solo, `/dr top 3` is a party of three. Without a number it shows all party sizes together.

On the island, the **“Server records”** board with the best results hangs **above the temple entrance, on the outside** (since 0.13.1 you can see it before going in, not from inside). And when someone clears the full raid for the first time or beats a server record, chat announces it to everyone online.

## First Steps

While you’re new, the right panel on your island has a **“First Steps”** block of five steps:

1. Open the Loadout Stand.
2. Step into portal 1.
3. Buy a gun in the raid shop.
4. Clear 1-4, that is, kill the first big boss.
5. Start upgrading the stand to the second level.

A step counts once, and completing a later one automatically closes the earlier ones. If you were already playing before the update, your progress comes from your history. The block disappears after the fifth step and isn’t shown during a raid. Besides it, once in a lifetime you get hints in the middle of the screen: at your first broken heart and at your first “Leave / Continue” choice.

More about the raid itself: [The 3-level raid](/wiki/run/raid).
