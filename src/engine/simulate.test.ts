import { describe, expect, test } from "bun:test";
import type { MapId } from "../board/board";
import { MAP_IDS } from "../board/board";
import type { BotLevel, GameState, PlayerId, Seat } from "./index";
import { actors, applyAction, chooseAction, createGame, isSurvivor } from "./index";

const seats = (survivors: number): Seat[] => [
  ...Array.from({ length: survivors }, (_, i): Seat => ({
    id: `s${i}`,
    name: `S${i}`,
    role: "survivor",
    look: i + 1,
    bot: true,
  })),
  { id: "z", name: "Viral", role: "viral", look: 1, bot: true },
];

function play(
  survivors: number,
  seed: number,
  level: (id: PlayerId) => BotLevel = () => "sharp",
  map?: MapId,
): GameState {
  let state = createGame(seats(survivors), seed, { map });
  for (let i = 0; i < 6000 && state.phase.kind !== "over"; i++) {
    const [actor] = actors(state);
    state = applyAction(state, actor!, chooseAction(state, actor!, level(actor!)));
    const held = Object.values(state.players)
      .filter(isSurvivor)
      .flatMap((s) => s.items).length;
    expect(held + state.deck.length + state.discard.length).toBe(46);
  }
  return state;
}

describe.each(MAP_IDS)("bots play whole games by the rules: %s", (map) => {
  for (const survivors of [2, 3, 4]) {
    test(`${survivors} survivors: every game finishes and both sides can win`, () => {
      const wins = { survivors: 0, viral: 0 };
      let rounds = 0;
      const games = 40;
      for (let seed = 1; seed <= games; seed++) {
        const end = play(survivors, seed, () => "sharp", map);
        if (end.phase.kind !== "over") throw new Error(`seed ${seed} never finished`);
        wins[end.phase.winner]++;
        rounds += end.round;
      }
      if (process.env.BALANCE) console.log(map, survivors, wins, "avg rounds", rounds / games);
      expect(wins.survivors).toBeGreaterThan(0);
      expect(wins.viral).toBeGreaterThan(0);
    }, 30_000);
  }
});

test("a better Viral lets fewer survivors out", () => {
  const escapes = (level: BotLevel) => {
    let total = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const { players } = play(4, seed, (id) => (id === "z" ? level : "sharp"));
      total += Object.values(players).filter((p) => isSurvivor(p) && p.escaped).length;
    }
    return total;
  };
  const [relaxed, sharp, ruthless] = [escapes("relaxed"), escapes("sharp"), escapes("ruthless")];
  expect(relaxed).toBeGreaterThan(sharp);
  expect(sharp).toBeGreaterThan(ruthless);
}, 30_000);
