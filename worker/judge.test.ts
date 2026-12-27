import { expect, test } from "bun:test";
import { actors, applyAction, chooseAction, createGame } from "../src/engine";
import { dailySetup } from "../src/session/daily";
import type { Move } from "../src/session/setup";
import { isToday, judge } from "./judge";

const DAY = "2026-12-14";

function play(day: string): Move[] {
  const { seats, seed, rules } = dailySetup(day);
  const moves: Move[] = [];
  let state = createGame(seats, seed, rules);
  while (state.phase.kind !== "over") {
    const by = actors(state)[0]!;
    const action = chooseAction(state, by);
    moves.push({ by, action });
    state = applyAction(state, by, action);
  }
  return moves;
}

test.each([DAY, "2026-12-28"])("a finished game counts with its real result: %s", (day) => {
  const verdict = judge(day, play(day));
  expect(verdict).not.toBeNull();
  expect(verdict!.rounds).toBeGreaterThan(1);
});

test("a game from another day, a broken one or half of one does not", () => {
  const moves = play(DAY);
  expect(judge("2026-12-15", moves)).toBeNull();
  expect(judge(DAY, moves.toSpliced(3, 1))).toBeNull();
  expect(judge(DAY, moves.slice(0, -1))).toBeNull();
});

test("today lasts as long as it does somewhere", () => {
  const noon = Date.parse("2026-12-14T12:00:00Z");
  expect(
    ["2026-12-12", "2026-12-13", "2026-12-14", "2026-12-15", "2026-12-16"].map((day) => isToday(day, noon)),
  ).toEqual([false, true, true, true, false]);
});
