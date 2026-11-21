import { expect, test } from "bun:test";
import type { Seat } from "./index";
import { applyAction, createGame } from "./index";

const SEATS: Seat[] = (["a", "b", "z"] as const).map((id) => ({
  id,
  name: id,
  role: id === "z" ? "viral" : "survivor",
  look: 1,
  bot: false,
}));

test("a scarce village still has a card in every house", () => {
  const { houses } = createGame(SEATS, 7, { scarce: true });
  expect(Math.min(...houses)).toBe(1);
  expect(houses.reduce((sum, count) => sum + count, 0)).toBe(28);
});

test("a fierce Viral gains two points each turn", () => {
  const points = (fierce: boolean) => {
    let state = createGame(SEATS, 3, { fierce });
    for (const id of state.order.slice(0, 2)) state = applyAction(state, id, { type: "skip" });
    const viral = state.players.z!;
    return viral.role === "viral" && viral.points;
  };
  expect([points(false), points(true)]).toEqual([1, 2]);
});
