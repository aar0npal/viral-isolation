import { expect, test } from "bun:test";
import type { GameState, Seat } from "./index";
import { actors, applyAction, chooseAction, createGame, viewFor } from "./index";

const seats: Seat[] = [
  { id: "a", name: "A", role: "survivor", look: 1, bot: false },
  { id: "b", name: "B", role: "survivor", look: 2, bot: true },
  { id: "z", name: "Z", role: "viral", look: 1, bot: true },
];
const posIn = (state: GameState, viewer: string | null) => viewFor(state, viewer).players.z!.pos;

/** The Viral walks one step, from `from` to `to`, with everybody else far away unless told otherwise. */
function walk(from: string, to: string, a = "d1", dark = true) {
  const state = createGame(seats, 1, { dark });
  state.order = ["a", "b", "z"];
  state.turn = 2;
  state.phase = { kind: "moving", steps: 2, trail: [from] };
  state.sighting = { at: from, now: false };
  state.players.z!.pos = from;
  state.players.a!.pos = a;
  state.players.b!.pos = "d1";
  return applyAction(state, "z", { type: "step", to });
}

test("a Viral far away keeps its place secret", () => {
  const state = walk("v", "n1");
  expect(posIn(state, "a")).toBe("v");
  expect(viewFor(state, "a").viralHidden).toBe(true);
  expect(viewFor(state, "a").phase).toMatchObject({ trail: ["v"] });
  expect(posIn(state, "z")).toBe("n1");
  expect(posIn(state, null)).toBe("v");
});

test("everyone sees it once it comes close to one of them", () => {
  const state = walk("v", "n1", "n3");
  expect(posIn(state, "b")).toBe("n1");
  expect(viewFor(state, "b").viralHidden).toBe(false);
});

test("without the house rule nothing is hidden", () => {
  expect(posIn(walk("v", "n1", "d1", false), "a")).toBe("n1");
});

test("bots finish games in the dark, and both sides can win", () => {
  const wins = { survivors: 0, viral: 0 };
  for (let seed = 1; seed <= 30; seed++) {
    let state = createGame(seats, seed, { dark: true });
    for (let i = 0; i < 6000 && state.phase.kind !== "over"; i++) {
      const by = actors(state)[0]!;
      state = applyAction(state, by, chooseAction(state, by));
    }
    if (state.phase.kind !== "over") throw new Error(`seed ${seed} never finished`);
    wins[state.phase.winner]++;
  }
  expect(wins.survivors).toBeGreaterThan(0);
  expect(wins.viral).toBeGreaterThan(0);
}, 20_000);
