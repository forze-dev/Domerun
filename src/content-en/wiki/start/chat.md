---
title: "Chat, private messages and TAB"
description: "How chat works in Domerun: the location tag, who hears whom, private messages with /msg and /r, /ignore, the party square and the TAB player list."
keywords: [chat, private messages, PM, msg, ignore, tab, player list, ping, party]
---

Just type in chat: there is nothing to switch. The tag before a name shows **where the author is right now**.

| Tag | What it means |
|---|---|
| `[Island]` | the player is on an island |
| `[Nether]` | the player is in the Nether |
| `[Raid]` | the player is in a raid |
| `[PM]` | a private message |

The nickname of a player with [VIP](/wiki/island/shop) is golden: in chat, private messages and TAB it has a crown and a tag without brackets in front: `VIP - nickname`. Above the head there is only the crown and the nickname. Without the resource pack the crown isn’t visible, just `VIP - nickname`.

## Who hears whom

- Everyone who isn’t in a raid shares **one chat**: on the islands and in the Nether.
- **A raid only hears itself**: these messages are seen only by its members, and you can’t write to everyone from a raid. The waiting room is part of the raid too. Anyone who dropped out and went back to their island is in the shared chat again.
- **Private messages always get through**, into a raid and out of it too.

## Party in chat

If the author is in your party, a **square of their color** stands before the name: `[Island] ■ Nick: Hi`. Only members of that party see it, others just see the name. There is no separate party chat or command for it.

## Private messages

| Command | What it does |
|---|---|
| `/msg nick text` | a private message; `/tell` and `/w` do the same |
| `/r text` | reply to the last person you talked to |
| `/ignore nick` | hide a player’s messages; the same command again brings them back |
| `/ignore` | the list of people you’re ignoring |

Clicking a name in chat fills in `/msg nick`. `/ignore` works on the shared chat and private messages, but not on raid chat.

## Chat rules

- There is spam protection: if you write too often or repeat yourself, the game asks you to wait.
- A message that looks like a password command isn’t sent.
- The `/me` command is disabled.
- A `[DR] ADMIN:` line, all in red, is an administrator announcement. Everyone sees it, in a raid too.

## Player list (TAB)

Hold **Tab**. The top shows how many players are online and how many of them are in a raid, the bottom shows the website address. A player’s row has the name, where they are (**Island**, **Nether** or **Raid** with the room number) and ping. Your party comes first and is marked with squares. [Skin](/wiki/start/skins) faces next to names are visible from client 1.21.9.
