---
title: "TikTok LIVE: gifts in the game"
description: "Streamer guide for Domerun: TikTok requests, /dr tiktok and /dr live, a supply for a follow, mobs for likes, stream images, the gift queue and what a 1000-coin gift wipes."
keywords: [tiktok, live, stream, streamer, gifts, follow, likes, broadcast, request, approval, images, overlay, dr live, dr tiktok, dr link, progress wipe]
---

Your TikTok LIVE viewers send gifts, and something happens to you in the game: mobs and bosses show up or help drops. Gifts only affect someone who has connected their stream themselves. The feature is new and still being tested. Short and visual: [Minecraft server with TikTok LIVE for streamers](/streaming/tiktok).

> **A gift of 1000 coins or more wipes your progress.** Before your first stream, read [what exactly disappears](#подарунок-від-1000-монет-стирає-прогрес).

## One-time setup

1. [Join the server](/wiki/start/how-to-join), register (`/register`), then log in with `/login`.
2. Send anything to [@domerun_bot](https://t.me/domerun_bot) and press **“🚀 Open mini app”**. In it, **“Link nickname”** gives you a code: send `/dr link CODE` in game chat. The code works for 10 minutes and only once. The bot doesn’t need your password.
3. On the **“Stream”** tab enter your TikTok handle: `@name`, `name` or a link to your profile. A short `vm.tiktok.com` link won’t work. The same in the game: `/dr tiktok name`.
4. Wait until an **admin approves** the request. Until then the stream won’t connect, neither from the mini app nor with `/dr live`.

You can do without Telegram too: `/dr tiktok` and `/dr live` work right from the game.

## TikTok request

The first connection of a handle is a request that an admin reviews. The bot tells you the decision, if it’s connected, and so does game chat, if you’re on the server. You can see the request status in the mini app on the “Stream” tab and with the `/dr tiktok` command.

- Approval happens once: after that your streams start right away.
- A new handle means a new request, and the previous stream is disconnected.
- After a rejection you can send a new request in 10 minutes. No more than 5 per day.
- Handles linked earlier are reviewed too.
- An admin can revoke approval, and then the stream stops.

One TikTok handle belongs to one player. If yours has already been taken, press **“Someone took my TikTok”** right there: an admin will look into that too.

## Every stream

1. Go LIVE on TikTok.
2. Join the server and type `/dr live` or press **“Start stream”** in the mini app.
3. Wait for the “Stream connected” message. Connecting can take up to half a minute.

If it doesn’t work the first time, the game tries again. Meanwhile `/dr live` shows the attempt number out of five, and the mini app shows the connection status. Gifts, follows and likes do nothing until “Stream connected”.

To stop: `/dr live stop` or the **“Stop”** button in the mini app. The stream disconnects on its own when the LIVE ends or you’ve been off the server for more than 5 minutes. A quick rejoin is fine. The whole server can have up to 5 streams at once.

## Energy for a stream

When a live connected through `/dr live` or Telegram has run for **20 minutes**, you get **+10 energy** above any reserve. No more than once a day (Kyiv time). About energy: [Energy](/wiki/island/energy).

## Stream images

So viewers can see what each gift does, send the bot `/overlay`. Your TikTok handle has to be entered already. You get 12 PNGs as files, with transparency preserved:

- panels with gifts and their effects: in a column, a grid, one row and two rows, with prices, icons only or without a background;
- a banner with the server name and address for the top of the frame;
- a background with an island for the bottom;
- separate “400 likes” (a mob) and “Follow” (a supply) images.

In TikTok LIVE Studio add the picture as an “Image” source, in OBS the same way. You can have them sent again after a minute.

## What gifts do

The price is for one gift in TikTok coins, not game coins. An unknown gift works like the nearest cheaper one in the table.

| Gift | In a raid | On the island |
|---|---|---|
| **Follow** of the streamer (not a gift) | a medkit, grenade or Molotov into your inventory, 1 time per stream per viewer | the same |
| **400 likes** from one viewer (not a gift) | a random mob | a skeleton, zombie or spider |
| **1** · Rose | a random mob | a skeleton, zombie or spider |
| **10** · Rosa | a chest: medkit, grenade, Molotov | the same |
| **20** · Perfume | a cage for 10 s | the same |
| **30** · Doughnut | an elite | 4 mobs: zombie, skeleton, spider, creeper |
| **99–100** · Little Crown, Tsar | [roulette](#рулетка) | roulette, some prizes differ |
| **199** · Sunglasses | all guns fully loaded | +40 island coins |
| **299** · Corgi | a mini-boss | 5 lit TNT around you |
| **500–999** · Money Gun, Swan and others | a big boss (30% of arena HP) | a Wither or a Warden |
| **1000+** · Galaxy, Lion and others | death and reset | death and reset |

- Mobs and bosses come with the viewer’s name (the ones for likes too), and regular mobs also glow with a white outline. In a raid they [pay raid coins](#монети-за-мобів-від-подарунків).
- Mobs can kill you: in a raid it’s an ordinary broken heart, on the island it’s an [ordinary death](/wiki/island/death): your items and experience drop, and a totem gets used up. In a party they can attack your friends too.
- **On the island gifts break blocks**, as in regular Minecraft: [which ones](#подарунки-ламають-острів). Raid rooms stay intact.
- TNT, the creeper and the Wither do damage as in regular Minecraft on Hard. Without armor, 5 TNT or a Wither appearing next to you can easily kill you. The roulette never finishes you off by itself.
- On the island mobs disappear after 90 s, and in a raid when you move on.
- No more than 20 living mobs from gifts and likes at once: extra cheap gifts are lost.
- More Perfume extends the cage up to 30 s. Right-click to take from the chest, it stands for 60 s.
- A raid in which even one gift, a mob for likes or a supply for a follow fired doesn’t go into personal [records](/wiki/run/records); the board above the temple does count it.

### Gifts break the island

Since 0.17.0 the TNT, creeper and Wither from gifts are real on the island: TNT and the creeper explode and take blocks with them, and the Wither appears with an explosion, shoots skulls and breaks blocks around it when hit.

- **These stay intact:** the temple (with the Storage, Loadout Stands and the Priest), the mines and the workshop with their workers and chests, the dome.
- **Everything else can disappear**, including your builds, chests, farms and a Nether portal you placed yourself. Items from broken chests drop on the ground.
- **Tip:** keep valuables in Storage (the temple chest): explosions don’t touch it (a gift [of 1000 coins or more](#подарунок-від-1000-монет-стирає-прогрес) wipes it too).
- Gifts don’t hurt other players, animals, armor stands or item frames.
- You can’t get out of the dome through a crater: the dome is unbreakable.

### Roulette

Since 0.14.3 the wheel has **ten options, 10% each**.

| In a raid | On the island |
|---|---|
| **10 strong mobs**: Brutes, Husks and Brewers | 10 zombies, skeletons and spiders with double HP |
| **Arsenal ×5**: a chest with 5 supply sets | the same |
| **Arsenal ×10**: a chest with 10 supply sets | the same |
| **Elite** | an armored strongman |
| **Elite ×5** | 5 armored strongmen |
| **1 heart and 1 HP** | you’re left with 1 HP |
| **All ammo** for all your guns, in the Stash too | +30 island coins |
| **Mini-boss** | a Wither or a Warden |
| **Loaded Remington 870** | 6 diamonds into the Chest |
| **Takes the weapon from your hand** | −30 island coins, but not below zero |

- One supply set: a medkit, a grenade and a Molotov.
- The **Remington** goes into your hands. If all three weapon slots are taken or you already hold a Remington, it goes into the [Stash](/wiki/run/stash). You can sell it in the [shop](/wiki/run/shop) for 60% of its price, like a bought one (since 0.16.0).
- **Takes the weapon:** the gun in your hand disappears with no replacement. If you’re holding the Glock 17, the knife or no weapon at all, all your grenades, Molotovs and medkits disappear. Armor and the Stash stay.

### Coins for mobs from gifts

Since 0.14.3 they pay raid coins in a raid, like regular ones.

| Who was killed | Solo | Party |
|---|---|---|
| Mob | 1 | 1 to the killer |
| Elite | 30 | 60 split equally |
| Mini-boss | 60 | 100 split equally |
| Big boss on level 1 / 2 / 3 | 100 / 150 / 200 | the same to each player |

- Elites and mini-bosses give more on deeper levels, just [like regular ones](/wiki/run/coins).
- On level 3 the real final boss gives no raid coins, while a boss from a gift gives 200.
- Nothing else: no drops, no candies, no quest progress, no stats.
- On the island there are no coins for these mobs.

## Follow

A viewer follows you during the stream (a free follow), and you get one random item in your inventory: a **medkit, grenade or Molotov**, with equal chances.

- One viewer gives such a supply once per stream.
- The line “❤ Follow from <name>: grenade!” appears under the boss bars. Several follows at once go in one line.
- If there is no room for the item, it lies at your feet.
- The supply arrives in a safe zone too. When you can’t receive it (for example, you’re visiting or in creative mode), it waits up to 10 minutes.
- A paid subscription and sharing the stream do nothing.
- A raid in which you got such a supply doesn’t go into personal [records](/wiki/run/records).

## Likes

**400 likes from one viewer** call one mob with their name, the same kind as for a Rose.

- Every viewer has their own counter. Likes count from the moment you connect to the stream, and the remainder stays with the viewer.
- The counters survive reconnects. A new stream and a server restart start from zero.
- TikTok doesn’t send every like message, so a viewer may need more than 400 taps.
- No more than 5 mobs come from one TikTok message.
- A “<name>: 400 likes” line appears in game chat.
- Such a mob follows the same rules as a mob for a gift: it waits until you leave the safe zone, counts toward the living mob limit, and pays coins in a raid.

## Waiting in a safe zone

While you can’t respond, dangerous gifts and mobs for likes wait: in a safe zone, the waiting room, while a boss is appearing, with a window open, in creative mode, or visiting someone else’s island. On screen you see a line like “Waiting at the exit: ☠ Boss from <name>, +2”.

After you leave there are **5 seconds of calm**, then the gifts arrive one at a time, every 3.5 s.

Open the chest (Rosa) with the right button. In a raid the items scatter on the ground, like from a room chest, and the chest itself stays until it’s opened and follows you onward. On the island the items go into your inventory, and the chest stands for 60 s.

The chest (Rosa) and ammo (Sunglasses) work right away in a raid safe zone, even with the shop open.

Gifts cheaper than 99 coins and mobs for likes wait no longer than 10 minutes. More expensive ones don’t expire, but the queue doesn’t survive a server restart.

## A gift of 1000 coins or more wipes your progress

A Galaxy, a Lion or any other gift of 1000 coins or more means instant death and a full reset, both in a raid and on the island. A totem won’t save you. In a party only you drop out, your friends play on.

**What disappears:**

- all island coins;
- raid coins, and nothing is paid out from this raid;
- the Storage (temple chest) with everything in it;
- the miner, the craftsman and the contents of their chests;
- the Loadout Stand level: back to the first, the current upgrade is cancelled;
- your whole inventory, including the armor you’re wearing.

**What stays:**

- items on the Loadout Stands;
- regular chests and blocks on the island, the ender chest;
- energy and experience;
- quests, records, stats;
- listings on the market.

Before the reset the game saves a snapshot, and **only an admin** can bring back what was wiped from it. It isn’t your button and it isn’t a guarantee.

Stopping the stream doesn’t cancel what’s already waiting in the queue. Such a gift fires when you’re able to receive it, even after rejoining, including one of 1000 coins or more. You can’t turn this threshold off just for yourself: if you aren’t ready to take the risk, don’t connect your stream.
