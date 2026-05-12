import { expect, test } from "bun:test";
import type { LogEntry } from "../engine";
import { luckiest, timeline } from "./moments";

test("puts each moment on the row of the player it happened to", () => {
  const log: LogEntry[] = [
    { id: 1, round: 1, type: "roll", player: "a", dice: [1], steps: 1 },
    { id: 2, round: 2, type: "house", player: "a", house: 3, found: "item" },
    { id: 3, round: 2, type: "house", player: "a", house: 4, found: "keycard" },
    { id: 4, round: 3, type: "infect", player: "b", by: "bite" },
    { id: 5, round: 4, type: "item", player: "a", item: "cure", target: "b" },
  ];
  const [a, b] = timeline({ log, order: ["a", "b"] });
  expect(a?.moments.map(({ id }) => id)).toEqual([3]);
  expect(b?.moments.map(({ icon, round }) => `${icon} ${round}`)).toEqual(["skull 3", "heart 4"]);
});

test("finds who had the best dice, once there are enough of them", () => {
  const roll = (id: number, player: string, dice: number[]) =>
    ({ id, round: id, type: "roll", player, dice, steps: 0 }) as const;
  expect(luckiest({ log: [roll(1, "a", [6, 6])] })).toBeNull();
  const log = [1, 2, 3].flatMap((i) => [roll(i, "a", [6, 5]), roll(i + 3, "b", [1, 2])]);
  expect(luckiest({ log: [...log, roll(9, "c", [6])] })).toEqual({ id: "a", average: 5.5 });
});
