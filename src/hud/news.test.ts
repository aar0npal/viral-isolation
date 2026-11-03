import { expect, test } from "bun:test";
import type { LogEntry } from "../engine";
import { byRound, isNews, lastSeen } from "./news";

type Line = LogEntry extends infer T ? (T extends LogEntry ? Omit<T, "id"> : never) : never;
const log = (lines: Line[]) => lines.map((line, i) => ({ ...line, id: i + 1 }) as LogEntry);

const evening = log([
  { type: "round", round: 1 },
  { type: "turn", player: "a", round: 1 },
  { type: "house", player: "a", house: 3, found: "item", round: 1 },
  { type: "turn", player: "b", round: 1 },
  { type: "roll", player: "b", dice: [1, 2], steps: 3, round: 1 },
  { type: "round", round: 2 },
  { type: "turn", player: "a", round: 2 },
]);

test("a player missed everything since their own turn ended", () => {
  expect(lastSeen(evening, "a")).toBe(4);
  expect(lastSeen(evening.slice(0, 2), "a")).toBe(2);
  expect(lastSeen(evening, "nobody")).toBe(2);
});

test("the log starts with the newest round and leaves out the turns", () => {
  expect(byRound(evening).map(({ round, entries }) => [round, entries.map((entry) => entry.type)])).toEqual([
    [1, ["house", "roll"]],
  ]);
});

test("a roll is no news, because everybody saw the dice", () => {
  expect(evening.filter(isNews).map((entry) => entry.type)).toEqual(["house"]);
});
