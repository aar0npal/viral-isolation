import { describe, expect, test } from "bun:test";
import type { GameState, Seat } from "./index";
import { actors, applyAction, chooseAction, createGame, isSurvivor } from "./index";

const seats = (survivors: number): Seat[] => [
  ...Array.from(
    { length: survivors },
    (_, i): Seat => ({
      id: `s${i}`,
      name: `S${i}`,
      role: "survivor",
      look: i + 1,
      bot: true,
    }),
  ),
  { id: "z", name: "Viral", role: "viral", look: 1, bot: true },
];

function play(survivors: number, seed: number): GameState {
  let state = createGame(seats(survivors), seed);
  for (let i = 0; i < 6000 && state.phase.kind !== "over"; i++) {
    const [actor] = actors(state);
    state = applyAction(state, actor!, chooseAction(state, actor!));
    const held = Object.values(state.players)
      .filter(isSurvivor)
      .flatMap((s) => s.items).length;
    expect(held + state.deck.length + state.discard.length).toBe(46);
  }
  return state;
}

describe("bots play whole games by the rules", () => {
  for (const survivors of [2, 3, 4]) {
    test(`${survivors} survivors: every game finishes and both sides can win`, () => {
      const wins = { survivors: 0, viral: 0 };
      let rounds = 0;
      const games = 40;
      for (let seed = 1; seed <= games; seed++) {
        const end = play(survivors, seed);
        if (end.phase.kind !== "over") throw new Error(`seed ${seed} never finished`);
        wins[end.phase.winner]++;
        rounds += end.round;
      }
      if (process.env.BALANCE) console.log(survivors, wins, "avg rounds", rounds / games);
      expect(wins.survivors).toBeGreaterThan(0);
      expect(wins.viral).toBeGreaterThan(0);
    }, 30_000);
  }
});
