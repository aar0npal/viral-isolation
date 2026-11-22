import { expect, test } from "bun:test";
import { createGame } from "../engine";
import { isFullCast } from "./cast";
import { MEDALS } from "./medals";
import type { GameRecord } from "./record";
import { CHAPTERS, chapterSetup, isOpen, starsFor } from "./story";

const played = (chapter: string, won: boolean, medals: string[] = []): GameRecord[number] => ({
  role: "survivor",
  won,
  rounds: 5,
  medals,
  chapter,
});

test("every chapter is a real game with one person and goals that exist", () => {
  for (const chapter of CHAPTERS) {
    const setup = chapterSetup(chapter);
    expect(isFullCast(setup)).toBe(true);
    expect(setup.seats.filter((seat) => !seat.bot).map((seat) => seat.role)).toEqual([chapter.role]);
    expect(() => createGame(setup.seats, setup.seed, setup.rules)).not.toThrow();
    for (const goal of chapter.goals) expect(MEDALS.map(({ id }) => id)).toContain(goal);
  }
});

test("stars add up over several tries", () => {
  const [first] = CHAPTERS;
  const earned = (record: GameRecord) => starsFor(first!, record).map((star) => star.earned);
  expect(earned([])).toEqual([false, false, false]);
  expect(earned([played("alarm", true, ["first"]), played("alarm", true, ["clean"])])).toEqual([true, true, true]);
  expect(earned([played("ground", true, ["first"])])).toEqual([false, false, false]);
});

test("losing a chapter still opens the next one", () => {
  expect([0, 1, 2].map((i) => isOpen(i, [played("alarm", false)]))).toEqual([true, true, false]);
});
