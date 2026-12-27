# <img src="./public/viral-isolation.svg" alt="" width="36" /> Viral Isolation

A 3D asymmetric board game for the browser. Up to four survivors search a mountain village for a keycard and the way
out. One Viral hunts them, and mutates as it feeds.

It began in 2023 as a companion app for a physical board game made in our Game Design (GAMEDES) class. The whole game is
now playable on screen, and the companion is still here for anyone with the real board.

![A game in progress](./screenshots/game.jpg)

[What changed since the box](CHANGELOG.md) lists every rule that differs from the printed game, and what was added. In the
game it is at `/changes`, with a form for feedback.

| ![The menu](./screenshots/menu.jpg) | ![An online room](./screenshots/room.jpg) |
| ----------------------------------- | ----------------------------------------- |

![Luna Pier, the second board](./screenshots/pier.jpg)

## Two boards

- **The village.** The board from the box: cliffs, a river and a wall to the gate.
- **Luna Pier.** An empty fair on an island, where the rides are the shortcuts. The big wheel lifts you to the skywalk,
  the coaster throws you across the west shore, and the ferry waits at the end of the long pier.

## Ways to play

- **Play now.** Any mix of people and bots on one screen, with or without a connection.
- **Play together.** Open a room, share its code, link or QR code, and play on your own screens. Latecomers can watch.
- **Story.** Nine chapters with their own rules and three stars each.
- **Daily game.** The same map, cards and dice for everybody, once a day. The two boards take turns.
- **I have the board.** The original companion: turn order, houses, events, skill points and results.

## Run it

You need [Bun](https://bun.sh).

```sh
bun install
bun run dev     # game and server together
bun run check   # types, lint, formatting and tests
bun run build && bun run e2e   # plays the built game in your Chrome
```

### Play at home without internet

**With phones only.** While you still have internet, everybody opens "Play together", then "Play without internet", and
waits until it says that the phone is ready. Later, one phone opens a table there. For each guest, the two phones scan each
other's QR code. They only need the same Wi-Fi or hotspot, which may have no internet.

**With a computer.** It hosts, and everybody plays in a browser on the same Wi-Fi. Run `bun install` once while you are still online, then:

```sh
bun run lan
```

It shows a QR code and an address for the others. Open a room there, as you would online. If their phones cannot reach
it, allow incoming connections for `node` or `bun` in the computer's firewall.

## How it is built

| Folder          | What it does                                                                      |
| --------------- | --------------------------------------------------------------------------------- |
| `src/board`     | Both boards as typed graphs                                                       |
| `src/engine`    | Every rule, as one pure function: `applyAction(state, player, action)`. Bots too. |
| `src/scene`     | The 3D village. Every model is built in code, over the team's own painted board.  |
| `src/hud`       | Cards, dice, skills, log and results                                              |
| `src/session`   | A local game, a replay and an online room behind one interface                    |
| `src/table`     | The referee of a game on several screens, for the server and for a host's phone   |
| `src/near`      | Direct lines between phones in the same room, set up with QR codes                |
| `src/audio`     | The team's event sounds, plus effects and ambience synthesized with Web Audio     |
| `src/changes`   | The changelog from `CHANGELOG.md`, and the feedback form                          |
| `src/companion` | The mode for people with the physical board                                       |
| `worker`        | The Cloudflare Worker: online rooms, open tables and the count of daily games     |

People, bots and the server share the same engine, so nobody can make an illegal move. Each player only sees what they are allowed to
see.

[`docs/architecture.md`](docs/architecture.md) explains how these fit together, and where to add things.

`bun scripts/assets.ts` rebuilds the web images from the original art, which is kept outside the repository.

## Deploy

The app is one Cloudflare Worker with static assets, managed with the
[`cf` CLI](https://www.npmjs.com/package/cf).

```sh
bunx cf auth login
bun run deploy
```

## The 2023 version

The original React, Express and MongoDB code is on the `legacy` branch. [`docs/react-lessons.md`](docs/react-lessons.md)
walks through what we would write differently today, and why.

## Credits

- [aaronpal](https://github.com/ubergonmx): producer and tech lead
- [MarcGabrielBaura](https://github.com/MarcGabrielBaura), [Jasper-Chua](https://github.com/Jasper-Chua),
  [JohnMarcSevillana](https://github.com/JohnMarcSevillana): development and QA
- [ysBoondocks](https://github.com/ysBoondocks): lead artist
- Sean and Carlo: game and level design, QA
- Daniel and Jaime: design, QA and building

![The physical game](./screenshots/vi-collage.png)
