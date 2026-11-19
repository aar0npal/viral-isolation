import { expect, test } from "bun:test";
import type { LogEntry } from "../engine";
import { awards } from "./awards";

const house = (id: number, player: string): LogEntry => ({
  id,
  round: 1,
  type: "house",
  player,
  house: id,
  found: "nothing",
});

test("the one who did something most gets the award", () => {
  const log = [house(1, "a"), house(2, "a"), house(3, "a"), house(4, "b")];
  expect(awards({ log })).toEqual([{ title: "Explorer", icon: "house", who: "a", reason: "3 houses searched" }]);
});

test("a tie wins nothing, and neither does too little", () => {
  const tie = [1, 2, 3].flatMap((id) => [house(id, "a"), house(id + 3, "b")]);
  expect(awards({ log: tie })).toEqual([]);
  expect(awards({ log: [house(1, "a")] })).toEqual([]);
});
