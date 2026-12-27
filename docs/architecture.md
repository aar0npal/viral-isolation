# How the game fits together

One rule explains most of the code: **the engine decides, everything else shows or asks.**

```
 person or bot          session                engine                 screen
 ─────────────   ───────────────────   ───────────────────────   ─────────────────
  picks an    →   LocalSession.send  →  applyAction(state, by,  →  viewFor(state, me)
  Action                                action) → new state         → React and three.js
```

## The engine never touches the browser

`src/engine` is plain TypeScript. `applyAction` copies the state, checks the rules, changes the copy and returns it. An
illegal action throws a `RuleError` and leaves the old state alone. That gives us four things:

- **Tests** set up a position, play one action and read the result. No browser, no clicks.
- **Bots** use the same function as people, so they cannot cheat by accident.
- **Saved games** are a seed, the seats and a list of moves. Loading one plays the moves again.
- **Replays, shared links and "Step back"** come from that same list.

The dice live in the state too, as one number (`rng`). The same seed and the same moves always give the same game, which
is how everybody gets the same daily game without a server.

**If you change a rule**, old move lists may stop fitting. `Play.tsx` starts such a game over, and `Replay.tsx` says that
it can no longer be shown.

## Secrets stay out of the screen

`viewFor(state, viewer)` removes what a player may not know: other hands, the deck, the dice seed and the hidden keycard
houses. Components only ever get a `GameView`. A mistake in the interface can look wrong, but it cannot leak a secret.

## A session runs a game

`Session` is a small interface: `subscribe`, `getSnapshot`, `send`, `open`, `close`. The game screen reads it with
`useSyncExternalStore` and does not know which kind it has.

| Session         | Where the moves come from                     |
| --------------- | --------------------------------------------- |
| `LocalSession`  | People at this screen, and bots on a timer    |
| `ReplaySession` | A finished game, which can jump to any moment |
| `OnlineSession` | A line to a referee: on the server, or near   |

## The server is a referee

`worker` is one Cloudflare Worker. It serves the built game, and answers `/api/*` with the help of Durable Objects:
small programs with their own storage, of which exactly one exists for each name.

| Object       | One for each | What it does                                                            |
| ------------ | ------------ | ----------------------------------------------------------------------- |
| `Room`       | room code    | Runs the game with the same engine, moves the bots and keeps the clock  |
| `DailyCount` | day          | Plays a finished daily game again, and counts the result if it was real |
| `Tables`     | (only one)   | Lists the rooms that anybody may join                                   |

Browsers send intentions ("roll", "step to n42"), never results. The room checks each one with `applyAction` and sends
everybody their own `viewFor`. So a changed browser can neither cheat nor peek.

A room sleeps between messages and costs nothing while people think. What a socket must remember through that sleep (whose
it is, which log entries it has) lives in its attachment. Everything timed shares the object's one alarm: bot moves,
the turn clock, the 20 seconds before a bot takes over a lost player's seat, and the clean-up of empty rooms.

The table itself is `src/table`: the referee, the lobby and the turn clock. It knows nothing about Cloudflare. `worker/room.ts`
only hands it WebSockets, storage and alarms. The parts without any Cloudflare API have plain unit tests, and
`e2e/game.test.ts` plays the whole thing in real browsers.

## The same referee on a phone

People in the same room can play without internet. The host's phone runs the referee (`src/near/table.ts`), and each guest
has a direct WebRTC line to it. Two browsers must first tell each other where they are. Usually a server passes that on.
Here two QR codes do: the guest scans the host's invitation, and the host scans the guest's answer. `src/near/signal.ts`
packs each one into about 140 letters.

- `NearLine` looks like a WebSocket on both ends, so neither the session nor the referee knows the difference.
- A line that breaks cannot be dialled again. The guest scans once more, and a token in their browser returns the seat.
- The host's phone holds every secret of the game. That is fine between siblings, but it is why online rooms stay on the
  server.

`offline.json`, written by a small plugin in `vite.config.ts`, lists every file of the game. The service worker fetches all
of them soon after the first visit, so the pages for this open without a connection.

## The village is code

There are no model files. `src/scene/kit.ts` has a few helpers that make boxes, balls and cones, paint them, and merge
them into one geometry. Characters, houses and trees are lists of such calls. The ground is the team's own painted board,
bent over a height map from `terrain.ts`.

Moving things change in `useFrame`, never through React state. React renders when the game changes, not on every frame.

## Sound without files

Most effects are synthesized in `src/audio/synth.ts`. The big events use the recordings from 2023. `playLog` turns new
log entries into sound, so an action never has to remember to play one.

## What a browser keeps

Everything stored starts with `viral-isolation:` and is checked with zod when it is read. Stored data can come from an
older version or a damaged file, so `readStored` returns `null` for anything that does not fit.

## Where do I put…

| You want to add | Start in                                                                           |
| --------------- | ---------------------------------------------------------------------------------- |
| A rule          | `src/engine/rules.test.ts`, then `actions.ts` or `turn.ts`                         |
| An event        | `src/engine/events.ts`; it needs a name, a text, a chance and a sound              |
| A board         | Its nodes next to `src/board/pier.ts`, its look next to `src/scene/pier`           |
| A character     | `src/scene/people.ts`, and a portrait in `public/pieces`                           |
| A hat           | `src/scene/hats.ts`                                                                |
| A medal         | `src/session/medals.ts`; it reads the finished game, so no counters needed         |
| A sound         | `src/audio/synth.ts`, with a caption in `captions.ts`                              |
| A message       | `src/session/protocol.ts`, then `src/table/referee.ts` and `src/session/online.ts` |
| A setting       | `src/ui/settings.ts`, with a default so older browsers keep theirs                 |
