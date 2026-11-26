import { expect, test } from "bun:test";
import { points, RANKS, standing } from "./rank";
import type { GameRecord } from "./record";

const game = (patch: Partial<GameRecord[number]> = {}): GameRecord[number] => ({
  role: "survivor",
  won: false,
  rounds: 6,
  medals: [],
  ...patch,
});

test("everybody starts as a newcomer", () => {
  expect(standing(points([]))).toMatchObject({ name: "Newcomer", level: 1, progress: 0 });
});

test("a medal counts once, however often it is won", () => {
  const once = points([game({ medals: ["clean"] })]);
  const twice = points([game({ medals: ["clean"] }), game({ medals: ["clean"] })]);
  expect(twice - once).toBe(points([game()]));
});

test("ranks climb, and the last one has nothing above it", () => {
  for (const [i, { from, name }] of RANKS.entries()) {
    expect(standing(from).name).toBe(name);
    if (i > 0) expect(standing(from - 1).name).toBe(RANKS[i - 1]!.name);
  }
  expect(standing(10_000)).toMatchObject({ next: null, progress: 1 });
});
