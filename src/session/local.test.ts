import { describe, expect, test } from "bun:test";
import type { Seat } from "../engine";
import { LocalSession } from "./local";
import { parseGame } from "./save";

const seats: Seat[] = [
  { id: "a", name: "A", role: "survivor", look: 1, bot: true },
  { id: "b", name: "B", role: "survivor", look: 2, bot: true },
  { id: "z", name: "Z", role: "viral", look: 1, bot: true },
];

const playFor = (session: LocalSession, moves: number) =>
  new Promise<void>((resolve) => {
    session.subscribe(() => {
      if (session.moves.length < moves) return;
      session.close();
      resolve();
    });
    session.open();
  });

describe("continuing a game", () => {
  test("the saved moves rebuild the same game", async () => {
    const setup = { seats, seed: 11, level: "relaxed" as const };
    const first = new LocalSession({ ...setup, pace: 0 });
    await playFor(first, 60);

    const saved = parseGame(JSON.stringify({ ...setup, moves: first.moves }))!;
    const second = new LocalSession({ ...saved, pace: 0 });
    expect(second.getSnapshot().view).toEqual(first.getSnapshot().view);
  });

  test("damaged saves are ignored", () => {
    expect(parseGame(null)).toBeNull();
    expect(parseGame("{oops")).toBeNull();
    expect(
      parseGame(JSON.stringify({ seats, seed: 1, level: "sharp", moves: [{ by: "a", action: "fly" }] })),
    ).toBeNull();
  });

  test("moves that break the rules are refused", () => {
    const moves = [{ by: "z", action: { type: "discard" as const, item: "cure" as const } }];
    expect(() => new LocalSession({ seats, seed: 1, moves })).toThrow();
  });
});
