import { expect, test } from "bun:test";
import { parseRecord, streak } from "./record";

const games = (...wins: boolean[]) => wins.map((won) => ({ role: "viral" as const, won, rounds: 9 }));

test("counts wins back from the latest game", () => {
  expect(streak([])).toBe(0);
  expect(streak(games(true, false))).toBe(0);
  expect(streak(games(false, true, true))).toBe(2);
  expect(streak(games(true, true))).toBe(2);
});

test("a damaged record starts over", () => {
  expect(parseRecord("{")).toEqual([]);
  expect(parseRecord(JSON.stringify(games(true)))).toEqual(games(true));
});
