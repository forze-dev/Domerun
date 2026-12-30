---
title: "Duels"
description: "1v1 duels in Domerun: how to challenge a player, what a duel ticket is, the fight to 2 wins on a canyon map, random spawn points, coins for the winner, the win rate and what happens to items."
keywords: [duel, duels, pvp, duel ticket, canyon, challenge, player versus player, give up, win rate]
---

Since 0.19.1 two players can fight on a canyon map with their own inventory and armor.

![The “Players” window: party, island and duel buttons in the rows, invites on top](../../../assets/duel/players-en.png)

## The duel ticket

![The duel ticket: a golden ticket with crossed pistols](../../../assets/duel/ticket.png)

- The ticket is needed by **the one who challenges**, and it has to be in their inventory. A ticket in a chest or in the Storage doesn’t count.
- It drops from the bosses **1-4, 2-4 and 3-4**: one to everyone who gets the reward for the boss, two each with [VIP](/wiki/island/shop). It arrives in the Storage with the raid loot.
- It’s an ordinary item: you can put it in a chest or sell it on the [market](/wiki/island/market).
- The ticket burns the moment both players are moved to the map.

## How to challenge

1. Open the [tablet](/wiki/island/tablet) and press “Players”. Or right-click with the ticket in your hand: “Players” opens right away.
2. Press the “Duel” button (crossed pistols) in the player’s row. `/dr duel invite nick` does the same.
3. The invite lasts **60 seconds**. Clicking the yellow button again cancels it.

You can challenge anyone who is online, not in a raid and not in a duel. While one of your invites is pending, you can’t challenge others with the same ticket. A duel costs no energy.

The challenged player accepts or declines: in “Players” or with the **[Accept]** and [Decline] buttons in chat.

## How the fight goes

- The map is a canyon in one of four themes (jungle, desert, winter, forest), with no mobs. There are 5 spawn points on each side of the canyon: every round each player gets a random point on their side.
- The opponent’s name above their head is hidden, so you can’t see it through walls.
- Before every round there is a 5 second countdown: you can’t move or shoot. Health and hunger are full, potion effects are removed.
- **After a kill there is an 8 second pause:** the body of the killed player lies on the map. The survivor walks around freely but can’t shoot or hit; the killed player is invisible, stays in place and looks at their body. Then both appear at new points and the 5 second countdown runs again.
- **First to 2 wins.** A round lasts 3 minutes; if the time runs out, nobody scores. There are no more than 3 counted rounds, then whoever has more wins, and an equal score is a draw.
- Died on your own (your grenade, a fall, lava): the point goes to your opponent. Both killed by one explosion: the round is played again.
- Everything except the dome can be destroyed. Every new duel gets a whole map.
- The map’s **launch pads** throw you, just like in a raid. Landing after a launch pad doesn’t hurt you, other falls do. They don’t throw during the countdown, but do throw the survivor in the pause after a kill, and a broken pad doesn’t either.
- **The well** instantly heals everyone standing on its plate to full. It goes off as soon as a wounded player steps on the plate. Then it’s dry, and a new round fills it again. If everyone on the plates is at full health, it isn’t used up. It doesn’t restore hunger, and a broken plate doesn’t work.

## Coins

| Result | Island coins |
|---|---|
| Win | +20, with [VIP](/wiki/island/shop) +40 |
| Loss | -10 (if you have fewer, all you have is taken) |
| Draw | no change |

Wins and losses go into the [duel win rate](/wiki/run/records): draws don’t count, and you get into the top on the temple board after 10 duels played.

## Items and armor

- Nothing of yours is lost from the inventory, even when you die.
- **What you use up doesn’t come back:** ammo, grenades, Molotovs, medkits, your placed blocks.
- Armor breaks or gets knocked into your inventory. When it’s full, it drops on the map, and only you can pick it up.
- Everything mined or taken on the map disappears after the duel. Your things left there return to your inventory, and if they don’t fit, to the Storage.
- Guns built at the [Gunsmith Table](/wiki/island/gunsmith) and their ammo work the same as on the island.

## What you can’t do

- Place shulker boxes, heads, item frames, paintings, armor stands, boats and minecarts.
- Use the enchanting table, ender chest, hoppers, dispensers, the crafter, campfires and other such blocks.
- Open the Storage, Market, Mail, Quests and “Players” on the tablet. “Home”, “Options”, “Profile” and skins stay open.

## Leaving and giving up

- **“Home”** on the tablet asks “Give up?”. If you give up, you lose.
- **Left the game:** your opponent waits, and you have 120 seconds to come back, otherwise you lose.
- **Server restart:** the duel is cancelled, coins don’t move, the ticket is burned.

## Commands

| Command | What it does |
|---|---|
| `/dr duel invite nick` | challenge to a duel |
| `/dr duel accept` | accept the invite |
| `/dr duel decline` | decline |
| `/dr duel cancel nick` | cancel your invite |
