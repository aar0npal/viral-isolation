import { describe, expect, test } from "bun:test";
import type { GameState, Seat } from "./index";
import { applyAction, createGame, currentPlayer, viral } from "./index";
import { routes } from "./routes";

const seats: Seat[] = [
  { id: "a", name: "A", role: "survivor", look: 1, bot: false },
  { id: "b", name: "B", role: "survivor", look: 2, bot: false },
  { id: "z", name: "Z", role: "viral", look: 1, bot: false },
];

function rolled(seed: number): GameState {
  const state = createGame(seats, seed);
  return applyAction(state, state.order[0]!, { type: "roll" });
}
const stepsIn = (state: GameState) => (state.phase.kind === "moving" ? state.phase.steps : 0);

describe("routes", () => {
  test("nothing is in reach before the roll", () => {
    expect(routes(createGame(seats, 1)).size).toBe(0);
  });

  test("every route can be walked to its end", () => {
    for (let seed = 1; seed <= 25; seed++) {
      const start = rolled(seed);
      for (const [goal, path] of routes(start)) {
        expect(path.length).toBeLessThanOrEqual(stepsIn(start));
        const mover = currentPlayer(start).id;
        const end = path.reduce((state, to) => applyAction(state, mover, { type: "step", to }), start);
        expect(end.players[mover]!.pos).toBe(goal);
      }
    }
  });

  test("no route leads through the Viral", () => {
    const state = rolled(3);
    const beside = [...routes(state)].find(([, path]) => path.length === 1)![0];
    viral(state).pos = beside;
    for (const [goal, path] of routes(state)) {
      if (goal !== beside) expect(path).not.toContain(beside);
    }
  });
});
