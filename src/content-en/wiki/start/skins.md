---
title: "Skins and capes"
description: "How your skin shows in Domerun: licensed account, TLauncher and Ely.by, the /skin menu, commands to change your skin and which capes are visible."
keywords: [skin, skins, cape, capes, TLauncher, Ely.by, premium account, change skin]
---

Other players see your real skin: from a **licensed account, TLauncher or Ely.by**. There is nothing to set up: after `/register` or `/login` the game looks for a skin by your name. Logging in doesn’t wait for it, so the skin may show up a bit later.

## Where the skin shows

- on your character;
- on player heads in menus;
- in the TAB player list (for client 1.21.9 and newer);
- on your hands in first person.

## Which skin gets picked

1. If the game recognizes a licensed account, it takes the skin from it.
2. Otherwise it searches by your name on TLauncher, then on Ely.by, then among licensed accounts.
3. If there is no skin anywhere, the default one stays.

## Pick it yourself

| Command | What it does |
|---|---|
| `/skin` | menu: your current skin and buttons with the options found: **[License]**, **[TLauncher]**, **[Ely.by]** |
| `/skin nick` | take the skin of another name |
| `/skin update` | check the skin again, for example after changing it in your launcher. No more than once a minute |
| `/skin reset` | go back to automatic selection |

The game remembers what you picked yourself. If you’re in a raid, the skin changes after it.

## Capes

Official Mojang capes are visible to everyone. TLauncher capes and custom cape images **are not visible**.

## If the skin is wrong

Change the skin in your launcher and type `/skin update`. If the skin service doesn’t respond, the game keeps the current skin: try later.
