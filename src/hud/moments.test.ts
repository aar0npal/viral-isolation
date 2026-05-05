import { expect, test } from "bun:test";
import type { LogEntry } from "../engine";
import { timeline } from "./moments";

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
