import { expect, test } from "bun:test";
import type { GameState } from "../engine";
import { actors, applyAction, createGame, viewFor } from "../engine";
import { advise } from "./advice";

const seats = ["a", "b", "z"].map((id) => ({
  id,
  name: id.toUpperCase(),
  role: id === "z" ? ("viral" as const) : ("survivor" as const),
  look: 1,
  bot: false,
}));

test("whoever only follows advice plays a whole legal game", () => {
  let state: GameState = createGame(seats, 11);
  for (let moves = 0; state.phase.kind !== "over"; moves++) {
    expect(moves).toBeLessThan(2000);
    const actor = actors(state)[0]!;
    const { text, action, path } = advise(viewFor(state, actor), actor);
    expect(text).not.toContain("undefined");
    expect(text.length).toBeGreaterThan(5);
    if (path) {
      // The tip shows the whole walk, so all of it has to be legal.
      for (const to of path) state = applyAction(state, actor, { type: "step", to });
    } else state = applyAction(state, actor, action);
  }
});
