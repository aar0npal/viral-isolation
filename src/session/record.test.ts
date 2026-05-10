import { expect, test } from "bun:test";
import type { GameRecord } from "./record";
import { streak, tally } from "./record";

const games = (...wins: boolean[]): GameRecord =>
  wins.map((won, i) => ({ role: "viral" as const, won, rounds: 9 + i, medals: [] }));

test("counts wins back from the latest game", () => {
  expect(streak([])).toBe(0);
  expect(streak(games(true, false))).toBe(0);
  expect(streak(games(false, true, true))).toBe(2);
  expect(streak(games(true, true))).toBe(2);
});

test("sums up one role at a time", () => {
  const record = games(false, true, true);
  expect(tally(record, "viral")).toEqual({ played: 3, won: 2, fastest: 10 });
  expect(tally(record, "survivor")).toEqual({ played: 0, won: 0, fastest: null });
});

test("sums up one character", () => {
  const [first, second, third] = games(true, false, true);
  const record: GameRecord = [{ ...first!, look: 2 }, { ...second!, look: 2 }, third!];
  expect(tally(record, "viral", 2)).toMatchObject({ played: 2, won: 1 });
  expect(tally(record, "viral", 1).played).toBe(0);
});
