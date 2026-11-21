import { expect, test } from "bun:test";
import type { Seat } from "./index";
import { createGame } from "./index";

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
