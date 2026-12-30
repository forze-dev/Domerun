---
title: "Mine and craftsmen"
description: "The miner and the craftsmen of a Domerun island: Mole, Wormwood, Temper and Ember. Hiring, upgrades to level 10, any food, what to dig at level 10. Prices and times in tables."
keywords: [mine, miner, Mole, Wormwood, Temper, Ember, alchemist, gunsmith, demolitionist, craftsman, workshop, mining, food, totem, chest, level, upgrade, what to dig]
---

Your island has mines and a craftsman’s workshop. The miner “digs” at the rock face, the craftsman works at his trade. Both are hired for island coins, put what they make into their own chest and keep working even when you’re not on the server.

## Who works here

| Name | Who he is | What he makes |
|---|---|---|
| Mole | miner | dirt, stone, wood, ore and other Overworld resources |
| Wormwood | alchemist, craftsman | medkits |
| Temper | gunsmith, craftsman | grenades |
| Ember | demolitionist, craftsman | Molotov cocktails |

You get **one craftsman** per player, so only one of Wormwood, Temper and Ember works for you. The game decides which one: new players get whichever trade is currently the rarest, to keep the numbers even. The trade doesn’t change. There’s no separate “totem mine” since 0.16.0: whoever had it got one of the three trades, and kept the level.

## Where the mines and workshop are

Since 0.19.0, instead of four separate plots there are:

- **to the left of the temple**, a shared yard for two miners with one “Mine” sign: Mole with his rock face is closer to you, behind him is the Nether miner’s place (closed for now, “soon”);
- **to the right**, a workshop for one craftsman. He doesn’t dig: he holds what he makes and works at a bench or stand.

There’s no longer a place for an End mine on the island. Your hired miner and craftsman, their levels, food and chests stay after the rebuild.

## The miner’s and the craftsman’s window

These windows are new since 0.16.0.

- **Not hired yet:** a portrait, a few words about him and a **“Buy”** button.
- **Hired:** a portrait, his state, **“Working”** or **“Resting”** (out of food), the **“Feed”** button, the “Speed”, “Eats”, “Digs” (“Makes” for a craftsman) and “Chest” plates, and a level row with the **“Upgrade”** button.
- **“Digs”** (**“Makes”**) opens a plain-text page: what he does now and what gets added at level 10.

## Upgrades

Since 0.16.0 a level doesn’t go up instantly. You need three things:

1. **island coins** (same prices as before);
2. **one item** from the list: a pickaxe, shovel, axe or something themed (tables below);
3. **time**: from 1 minute for the first upgrade to 9 hours for the last.

Press “Upgrade”: the “Upgrade” window opens with what will change and one slot. Keep the required item in your inventory and click it. The item and coins are taken once the upgrade starts. Neither the miner nor the craftsman accepts enchanted or renamed items.

While upgrading, the miner or craftsman keeps working at his old level, and the timer runs even without you. If you don’t want to wait, the **“Finish”** button completes the level at once: 1 coin per every 2 minutes left (rounded up, at least 1). You can upgrade the miner and the craftsman at the same time. Levels you already bought are kept, and no items are asked for them.

## Food

The miner and the craftsman only work while they have food.

- **He eats any Minecraft food.** Bread, potatoes, meat, fish, golden carrots and cake have their own values (table below), and since 0.16.0 they give twice as much time. Other food gives 4 minutes per hunger point it restores.
- **“Feed”** takes food from your inventory: the simplest first, and no more than fits in the stock. It doesn’t touch golden apples, including enchanted ones. Bowls and bottles are returned.
- **The food stock** has a cap that grows with level: from 4 hours at level one to 8 hours at level ten. A newly hired one starts hungry. Food above the cap isn’t lost.

| Level | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| Max food stock (h:min) | 4:00 | 4:25 | 4:55 | 5:20 | 5:45 | 6:15 | 6:40 | 7:05 | 7:35 | 8:00 |

## What the regular mine digs

Up to level 10 Mole produces **one random item per interval**: any Overworld resource, with odds by rarity across five groups (common, uncommon, rare, epic, legendary). The higher the level, the shorter the interval and the better the odds of rare stuff. No Nether or End items, no ore blocks (only raw materials).

### Level 10: “What to dig”

Instead of “Upgrade” you get the **“What to dig”** button with **5 free slots**. Any allowed item can go into each one, the same items too.

- Click an item in your inventory and it goes into a slot. It’s only a sample: the item stays with you.
- **At least one slot filled:** the miner digs only what you picked, all filled slots at once. Every slot has its own timer set by the rarity of its item: for example, gunpowder in all 5 slots gives 5 gunpowder per 40 minutes.
- **All slots empty:** he digs random loot, as before.
- Clicking a slot with an item removes it. If you change the item in a slot, its timer starts over.
- Gunpowder counts as epic here. You can’t pick Nether or End items, lava or obsidian.

## The craftsman’s workshop

Medkits, grenades and Molotov cocktails all take the same time: **1 hour at level 1, 30 minutes at level 10**, with the time dropping evenly in between.

**From level 10 every craftsman also makes Totems of Undying**: 1 per 4 hours, alongside the main item. They share the same food.

## The bottomless chest

The chest has no space limit: everything the miner digs or the craftsman makes is kept, and identical items stack up. Open it from the “Chest” plate in his window or by right-clicking the chest block on his plot. Items are laid out as real stacks: 76 Molotovs are 64 and 12 in two slots. A click picks up a stack onto the cursor, a right-click takes half, Shift+click moves it to your inventory, a number key puts it in the hotbar, and a **double-click gathers identical items from all pages and your inventory**. “Take all” takes everything, and whatever doesn’t fit stays in the chest. Only the island’s owner can open the chest.
