---
title: "Rooms and waves"
description: "How Domerun raid rooms work: timer, sleeping and new mobs, the elite, the exit, themes, seven room types and themed floors. Room numbers in a table."
keywords: [room, waves, timer, elite, exit, spawn, themes, jungle, desert, winter, forest, hub, tower, maze, islets, canyon, ruins, rotation, 7 types, well, chest]
---

Each of the three raid levels has three rooms (on the first one, 1-1, 1-2, 1-3). Every room is a big multi-storey building full of mobs. Your job: survive until the timer runs out and reach the exit.

## Timer and exit

The room timer is **2:00, 2:15 and 2:30** for rooms 1, 2 and 3 (on every raid level; before 0.13.0 it was 15 seconds longer). When time is up the exit opens, but that doesn’t end the fight.

- Spawning **doesn’t stop**, but only while the room’s mini-boss is alive. Once it dies, no new mobs appear (see “Mobs in a room” below). Room 1-1 has no mini-boss, so there spawning stops 45 seconds after the exit opens.
- About 20 seconds after the timer ends, mobs from other floors move to the exit floor in waves (10 every 3 seconds). A mob with no living player near it on its floor may vanish and reappear where the exit is.
- While spawning is still going, all new mobs appear only on the exit floor.
- The exit leads to a safe zone. Until every living player has stepped into it, the room stays dangerous.

## Mobs in a room

- **Sleeping mobs.** The room is already populated when you walk in: most mobs are asleep. They wake up when you get within about 24 blocks, shoot nearby or hit them. They are spread across floors like this: 40% on the first, 40% on the second, the rest split evenly between the others.
- **New mobs** appear to replace killed ones **on the same floor as you** and in the areas closest to you.
- The total number of mobs alive at once is capped, and some of those slots are reserved for the “onslaught” (a separate wave of mobs). The cap depends on party size and raid level, see [Spawning and onslaughts](/wiki/mobs/spawning).
- Regular mobs that end up far from every player may vanish and reappear closer.
- **A lull after the mini-boss.** As soon as the room’s mini-boss is killed, no more new mobs appear: no steady stream, no bursts, no elites, no well ambush, no replacements for distant mobs. Those already roaming the map stay, you can finish them off, and they pay as usual. In room 1-1 (no mini-boss) spawning stops 45 seconds after the exit opens. Boss arenas (X-4) haven’t changed.

For who exactly shows up see the [Bestiary](/wiki/mobs/bestiary), and for spawn rules see [Spawning and onslaughts](/wiki/mobs/spawning).

## Elite

In the middle of a room an **elite** appears: a yellow mob with a big pool of HP. A room has as many of them as the raid level number (1 / 2 / 3). The first one arrives after the time shown in the table, counted from the start of the fight in the room, and the next ones follow 30 to 10 seconds apart (the more elites, the shorter the gap), but no later than 90% of the timer. It pays raid coins split equally between everyone in the raid. More in [Elites](/wiki/mobs/elites).

## Chests and the well

- Every floor of a room has an ordinary **chest**. Click it: the chest disappears and scatters grenades or Molotovs around (one for each raid member).
- One **well** per room, on one of the upper floors (which one depends on the room type). If you come closer than 50 blocks, an ambush of 20 mobs appears nearby. The pressure plates around the well heal everyone close: 10 HP over 10 seconds, once, then the well runs dry. The well doesn’t restore hearts.

## Themes

Every room has one of four themes, and its first floor gets a themed surface:

| Theme | First floor |
|---|---|
| Forest | shallow pools sunk half a block into the floor |
| Desert | soul sand (slows both players and mobs) and small puddles of lava |
| Jungle | swamp pools and sweet berry bushes (you can’t pick them) |
| Winter | a normal floor |

**Lava** is dangerous to mobs and to you: for a player in a raid, fire from lava lasts no more than 3 seconds, and a lava hit deals no more than 2 HP of damage.

## Room types

Since 0.12.0 there are **seven room types**. Four are old: classic (a multi-storey building), hub, tower and maze. Three are new: **islets** (a dome, four tiers, islets of different sizes and a river flowing into nowhere; since 0.13.1 they only show up on levels 2 and 3, never on the first), **canyon** (a chasm with a stream, ledges, bridges and a little town under a dome) and **ruins** (a three-storey castle with a great hall, a bridge to a platform with a well on a huge tree, and decorations all around). All the new types come in all four themes and in sizes to fit the party.

Types are put into a plan when the raid starts, with this rotation:

- **The whole raid (nine rooms).** You’ll see all seven types, plus two more rooms of old types. The order is random: the new ones aren’t pushed to the front, and an old one can come first or last.
- **Islets never appear on the first level:** they only go to level 2 or 3 (since 0.13.1).
- **The three rooms of one level are always of different types** and different themes. The boss arena isn’t part of the rotation: the boss picks it.

Room size depends on the number of players in the party; the old rooms are the same for everyone (152, 168 and 184 blocks per side for rooms 1, 2 and 3).
