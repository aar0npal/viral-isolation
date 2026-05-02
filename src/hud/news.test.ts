import { expect, test } from "bun:test";
import type { GameView, LogEntry } from "../engine";
import { recap } from "./news";

type Line = LogEntry extends infer T ? (T extends LogEntry ? Omit<T, "id" | "round"> : never) : never;
const view = (lines: Line[]) =>
  ({ log: lines.map((line, i) => ({ ...line, id: i + 1, round: 1 })) }) as unknown as GameView;

test("tells the news between two of my turns, in order", () => {
  const log = view([
    { type: "infect", player: "b", by: "bite" },
    { type: "turn", player: "a" },
    { type: "house", player: "a", house: 3, found: "item" },
    { type: "turn", player: "b" },
    { type: "roll", player: "b", dice: [1, 2], steps: 3 },
    { type: "house", player: "b", house: 5, found: "nothing" },
    { type: "item", player: "b", item: "food" },
    { type: "skill", player: "z", skill: "tank" },
    { type: "infect", player: "a", by: "vomit" },
    { type: "turn", player: "a" },
  ]);
  expect(recap(log, "a").map((entry) => entry.type)).toEqual(["item", "skill", "infect"]);
});

test("says nothing on the first turn", () => {
  expect(recap(view([{ type: "turn", player: "a" }]), "a")).toEqual([]);
});
