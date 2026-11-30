import { expect, test } from "bun:test";
import { diceRolled } from "./dice";
import { LocalSession } from "./local";
import { CHAPTERS, chapterSetup } from "./story";

test("counts every die a person threw, and none of the bots'", () => {
  const setup = chapterSetup(CHAPTERS[0]!);
  const bots = setup.seats.map((seat) => ({ ...seat, bot: true }));
  const session = new LocalSession({ ...setup, seats: bots, pace: 0 });
  session.finish();
  const thrown = session
    .getSnapshot()
    .view!.log.flatMap((entry) => (entry.type === "roll" && entry.player === "s1" ? entry.dice : []));
  const total = (faces: number[]) => faces.reduce((sum, count) => sum + count, 0);
  expect(total(diceRolled([{ ...setup, moves: [...session.moves] }]))).toBe(thrown.length);
  expect(total(diceRolled([{ ...setup, seats: bots, moves: [...session.moves] }]))).toBe(0);
});
