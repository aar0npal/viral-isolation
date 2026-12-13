import { describe, expect, test } from "bun:test";
import type { Seat } from "../engine";
import { applyAction, actors, chooseAction, createGame } from "../engine";
import type { Move } from "./setup";
import { ReplaySession } from "./replay";

const seats: Seat[] = [
  { id: "a", name: "A", role: "survivor", look: 1, bot: true },
  { id: "b", name: "B", role: "survivor", look: 2, bot: true },
  { id: "z", name: "Z", role: "viral", look: 1, bot: true },
];

function playOut(seed: number) {
  const moves: Move[] = [];
  let state = createGame(seats, seed);
  while (state.phase.kind !== "over") {
    const by = actors(state)[0]!;
    const action = chooseAction(state, by);
    moves.push({ by, action });
    state = applyAction(state, by, action);
  }
  return { moves, end: state };
}

describe("a replay", () => {
  const { moves, end } = playOut(4);
  const replay = new ReplaySession({ seats, seed: 4, level: "sharp", moves });
  const view = () => replay.getSnapshot().view!;

  test("starts at the opening and ends at the result", () => {
    expect(view().round).toBe(1);
    replay.seek(Infinity);
    expect(view().phase).toEqual(end.phase);
    expect(replay.position).toBe(moves.length);
  });

  test("skips whole turns both ways", () => {
    replay.seek(0);
    replay.skipTurn(1);
    expect(view().turn).toBe(1);
    replay.skipTurn(1);
    expect(view().turn).toBe(2);
    replay.skipTurn(-1);
    expect(view().turn).toBe(1);
  });

  test("jumps from highlight to highlight, then to the end", () => {
    expect(replay.highlights.length).toBeGreaterThan(0);
    replay.seek(0);
    const stops = replay.highlights.map(() => {
      replay.skipToHighlight();
      return replay.position;
    });
    expect(stops).toEqual(stops.toSorted((a, b) => a - b));
    for (let i = 0; i < 3; i++) replay.skipToHighlight();
    expect(replay.position).toBe(moves.length);
  });

  test("follows everybody's path up to this moment", () => {
    replay.seek(0);
    expect([...replay.paths.values()].map((path) => path.length)).toEqual([1, 1, 1]);
    replay.seek(Infinity);
    for (const [id, path] of replay.paths) expect(path.at(-1)).toBe(end.players[id]!.pos);
  });

  test("never leaves the game", () => {
    replay.seek(-5);
    expect(replay.position).toBe(0);
    replay.skipTurn(-1);
    expect(replay.position).toBe(0);
  });
});
