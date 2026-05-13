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

| You want to add | Start in                                                                   |
| --------------- | -------------------------------------------------------------------------- |
| A rule          | `src/engine/rules.test.ts`, then `actions.ts` or `turn.ts`                 |
| An event        | `src/engine/events.ts`; it needs a name, a text, a chance and a sound      |
| A character     | `src/scene/people.ts`, and a portrait in `public/pieces`                   |
| A hat           | `src/scene/hats.ts`                                                        |
| A medal         | `src/session/medals.ts`; it reads the finished game, so no counters needed |
| A sound         | `src/audio/synth.ts`, with a caption in `captions.ts`                      |
| A setting       | `src/ui/settings.ts`, with a default so older browsers keep theirs         |
