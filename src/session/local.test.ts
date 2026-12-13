import { describe, expect, test } from "bun:test";
import { getNode } from "../board/board";
import type { Seat } from "../engine";
import { actors, applyAction, chooseAction, createGame, isActive, legalSteps } from "../engine";
import type { Move } from "./setup";
import { LocalSession } from "./local";
import { savedSchema } from "./setup";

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

    const saved = savedSchema.parse(JSON.parse(JSON.stringify({ ...setup, moves: first.moves })));
    const second = new LocalSession({ ...saved, pace: 0 });
    expect(second.getSnapshot().view).toEqual(first.getSnapshot().view);
  });

  test("damaged saves are refused", () => {
    const moves = [{ by: "a", action: "fly" }];
    expect(savedSchema.safeParse({ seats, seed: 1, level: "sharp", moves }).success).toBe(false);
  });

  test("moves that break the rules are refused", () => {
    const moves = [{ by: "z", action: { type: "discard" as const, item: "cure" as const } }];
    expect(() => new LocalSession({ seats, seed: 1, moves })).toThrow();
  });
});

describe("taking back a step", () => {
  const person: Seat[] = seats.map((seat) => ({ ...seat, bot: false }));
  const step = (session: LocalSession) => {
    const to = legalSteps(session.getSnapshot().view!).find((link) => getNode(link.to).kind === "regular")!.to;
    session.send({ type: "step", to });
  };

  test("returns to where the walk came from", () => {
    const session = new LocalSession({ seats: person, seed: 3 });
    session.send({ type: "roll" });
    expect(session.canUndo).toBe(false);
    const { view } = session.getSnapshot();
    step(session);
    expect(session.canUndo).toBe(true);
    session.undo();
    expect(session.getSnapshot().view).toEqual(view);
    expect(session.moves).toHaveLength(1);
    expect(session.canUndo).toBe(false);
  });

  test("the dice cannot be rolled again", () => {
    const session = new LocalSession({ seats: person, seed: 3 });
    session.send({ type: "roll" });
    session.undo();
    expect(session.moves).toHaveLength(1);
  });
});

describe("skipping to the end", () => {
  const withPerson: Seat[] = [{ id: "a", name: "A", role: "survivor", look: 1, bot: false }, ...seats.slice(1)];

  test("waits until nobody has a turn left to take", () => {
    const session = new LocalSession({ seats: withPerson, seed: 11, pace: 0 });
    session.finish();
    expect(session.getSnapshot().view!.phase.kind).not.toBe("over");
  });

  test("plays the bots out once the person is gone", () => {
    for (let seed = 1; seed < 60; seed++) {
      // Bots play a whole game first, to find one where the person leaves before the end.
      const moves: Move[] = [];
      let state = createGame(withPerson, seed);
      while (state.phase.kind !== "over" && isActive(state.players.a!)) {
        const by = actors(state)[0]!;
        const action = chooseAction(state, by);
        moves.push({ by, action });
        state = applyAction(state, by, action);
      }
      if (state.phase.kind === "over") continue;
      const session = new LocalSession({ seats: withPerson, seed, moves, pace: 0 });
      expect(session.canFinish).toBe(true);
      session.finish();
      expect(session.getSnapshot().view!.phase.kind).toBe("over");
      expect(session.canFinish).toBe(false);
      return;
    }
    throw new Error("No game ended early for the person.");
  });
});

test("bots wait while somebody reads", async () => {
  const session = new LocalSession({ seats, seed: 3, pace: 0 });
  session.hold(true);
  session.open();
  await Bun.sleep(20);
  expect(session.moves.length).toBe(0);
  session.hold(false);
  await Bun.sleep(20);
  expect(session.moves.length).toBeGreaterThan(0);
  session.close();
});
