import { expect, test } from "bun:test";
import type { GameState, Survivor } from "../engine";
import { applyAction, createGame, viewFor } from "../engine";
import { hintFor } from "./hints";

const game = () => {
  const state = createGame(
    [
      { id: "a", name: "A", role: "survivor", look: 1, bot: false },
      { id: "b", name: "B", role: "survivor", look: 2, bot: true },
      { id: "z", name: "Z", role: "viral", look: 1, bot: true },
    ],
    3,
  );
  const me = state.players[state.order[0]!] as Survivor;
  me.items = [];
  return { state, me };
};
const hint = (state: GameState, me: Survivor) => hintFor(viewFor(state, me.id), me)?.id;

test("hints follow the game", () => {
  const { state, me } = game();
  expect(hint(state, me)).toBe("start");
  expect(hint(applyAction(state, me.id, { type: "roll" }), me)).toBe("move");
  me.items = ["food"];
  expect(hint(state, me)).toBe("cards");
  me.keycards = 1;
  expect(hint(state, me)).toBe("exit");
  me.infected = true;
  expect(hint(state, me)).toBe("infected");
});
