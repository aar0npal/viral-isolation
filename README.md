# <img src="./public/viral-isolation.svg" alt="" width="36" /> Viral Isolation

A 3D asymmetric board game for the browser. Up to four survivors search a mountain village for a keycard and the way
out. One Viral hunts them, and mutates as it feeds.

It began in 2023 as a companion app for a physical board game made in our Game Design (GAMEDES) class. The whole game is
now playable on screen, and the companion is still here for anyone with the real board.

![A game in progress](./screenshots/game.jpg)

## Ways to play

- **Play now.** Any mix of people and bots on one screen.
- **I have the board.** The original companion: turn order, houses, events, skill points and results.

## Run it

You need [Bun](https://bun.sh).

```sh
bun install
bun run dev     # the game, at localhost:5173
bun run check   # types, lint, formatting and tests
```

## How it is built

| Folder          | What it does                                                                      |
| --------------- | --------------------------------------------------------------------------------- |
| `src/board`     | The printed board as a typed graph                                                |
| `src/engine`    | Every rule, as one pure function: `applyAction(state, player, action)`. Bots too. |
| `src/scene`     | The 3D village. Every model is built in code, over the team's own painted board.  |
| `src/hud`       | Cards, dice, skills, log and results                                              |
| `src/session`   | Runs a local game: people share the screen, bots fill the other seats             |
| `src/audio`     | The team's event sounds, plus effects and ambience synthesized with Web Audio     |
| `src/companion` | The mode for people with the physical board                                       |

People and bots share the same engine, so nobody can make an illegal move. Each player only sees what they are allowed to
see.

[`docs/architecture.md`](docs/architecture.md) explains how these fit together, and where to add things.

`bun scripts/assets.ts` rebuilds the web images from the original art, which is kept outside the repository.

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
