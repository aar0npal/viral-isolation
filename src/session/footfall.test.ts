import { expect, test } from "bun:test";
import { footfall } from "./footfall";
import { LocalSession } from "./local";
import { chapterSetup, CHAPTERS } from "./story";

function finished(person: boolean) {
  const setup = chapterSetup(CHAPTERS[0]!);
  const seats = setup.seats.map((seat) => ({ ...seat, bot: true }));
  const session = new LocalSession({ ...setup, seats, pace: 0 });
  session.finish();
  return { ...setup, seats: person ? setup.seats : seats, moves: [...session.moves] };
}

test("counts the nodes a person stood on, and leaves out the bots", () => {
  const visits = footfall([finished(true)]);
  expect(visits.size).toBeGreaterThan(5);
  expect(footfall([finished(false)]).size).toBe(0);
});

test("adds games together and skips broken ones", () => {
  const game = finished(true);
  const [node, once] = [...footfall([game])][0]!;
  const broken = { ...game, moves: [{ by: "s1", action: { type: "end" as const } }, ...game.moves] };
  expect(footfall([game, broken, game]).get(node)).toBe(once * 2);
});
