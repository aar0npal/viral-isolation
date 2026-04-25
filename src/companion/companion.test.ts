import { describe, expect, test } from "bun:test";
import type { CompanionAction, CompanionGame } from "./companion";
import { companionReducer, companionSchema, currentSurvivor, startCompanion, VIRAL } from "./companion";
import { savedSchema } from "./storage";

const start = (survivors = 3) =>
  startCompanion(
    Array.from({ length: survivors }, (_, i) => ({ name: `S${i + 1}`, look: i + 1 })),
    "Viral",
    7,
  );

const run = (game: CompanionGame, ...actions: CompanionAction[]) => actions.reduce(companionReducer, game);

const toViral = (game: CompanionGame) => {
  while (currentSurvivor(game)) game = companionReducer(game, { type: "end-turn" });
  return game;
};

const freeze = <T extends object>(value: T): T => {
  for (const child of Object.values(value)) if (child && typeof child === "object") freeze(child);
  return Object.freeze(value);
};

describe("companion", () => {
  test("the Viral goes last, houses hold 50 items", () => {
    const game = start(4);
    expect(game.order.at(-1)).toBe(VIRAL);
    expect(game.houses.reduce((a, b) => a + b)).toBe(50);
  });

  test("the diary tells what happened and keeps what was found a secret", () => {
    const game = toViral(run(start(), { type: "search", house: 4 }));
    const { diary } = run(game, { type: "infect", id: "survivor-2" });
    expect(diary.map(({ text }) => text)).toEqual([expect.stringMatching(/^S\d searched house 4$/), "S2 was infected"]);
  });

  test("never mutates the previous state", () => {
    const game = freeze(start());
    const actions: CompanionAction[] = [
      { type: "search", house: 4 },
      { type: "infect", id: "survivor-1" },
      { type: "draw", table: "node" },
      { type: "end-turn" },
    ];
    for (const action of actions) expect(() => companionReducer(game, action)).not.toThrow();
  });

  test("a house gives up a keycard only to its owner, and only once", () => {
    const game = start();
    const me = currentSurvivor(game)!;
    const found = run(game, { type: "search", house: me.keycardHouse });
    expect(found.result).toEqual({ kind: "house", house: me.keycardHouse, found: "keycard" });
    expect(currentSurvivor(found)!.hasKeycard).toBe(true);
    expect(run(found, { type: "search", house: me.keycardHouse })).toBe(found);
  });

  test("an emptied house says so", () => {
    const game = start();
    const house = (currentSurvivor(game)!.keycardHouse % 17) + 1;
    const empty = { ...game, houses: game.houses.map(() => 0) };
    expect(run(empty, { type: "search", house }).result).toEqual({ kind: "house", house, found: "nothing" });
  });

  test("the Viral earns 1 point per turn and 2 per infection, and skills cost 3", () => {
    let game = toViral(start());
    expect(game.viral.points).toBe(1);
    game = run(game, { type: "infect", id: "survivor-1" }, { type: "learn", skill: "pathfinder" });
    expect(game.viral).toMatchObject({ points: 0, skills: ["pathfinder"], infections: 1 });
    expect(run(game, { type: "learn", skill: "acidReflux" })).toBe(game);
  });

  test("killing needs Apex", () => {
    const game = start();
    expect(run(game, { type: "kill", id: "survivor-1" })).toBe(game);
  });

  test("survivors who leave the board lose their turns", () => {
    const game = start();
    const me = currentSurvivor(game)!;
    let next = run(game, { type: "escape", id: me.id });
    expect(currentSurvivor(next)!.id).not.toBe(me.id);
    for (let i = 0; i < 6; i++) {
      next = run(next, { type: "end-turn" });
      expect(next.order[next.turn]).not.toBe(me.id);
    }
  });

  test("keycards are announced on round 7 with 3 survivors", () => {
    let game = start(3);
    while (game.round < 7) game = run(game, { type: "end-turn" });
    expect(game.result).toEqual({ kind: "announce" });
    expect(run(game, { type: "end-turn" }).result).toBeNull();
  });

  test("ends when nobody healthy is left on the board", () => {
    const [a, b, c] = start(3).survivors;
    const viralWins = run(
      start(3),
      { type: "infect", id: a!.id },
      { type: "infect", id: b!.id },
      { type: "infect", id: c!.id },
    );
    expect(viralWins.winner).toBe("viral");
    const oneEscapes = run(
      start(3),
      { type: "infect", id: a!.id },
      { type: "infect", id: b!.id },
      { type: "escape", id: c!.id },
    );
    expect(oneEscapes.winner).toBe("survivors");
  });
});

describe("saved games", () => {
  test("round-trip", () => {
    const game = start();
    expect(savedSchema.parse(JSON.parse(JSON.stringify({ game, past: [game] })))).toEqual({ game, past: [game] });
  });

  test("damaged saves are ignored", () => {
    expect(savedSchema.safeParse({ game: { round: "two" }, past: [] }).success).toBe(false);
    expect(companionSchema.safeParse({ ...start(), turn: 9 }).success).toBe(false);
    expect(companionSchema.safeParse({ ...start(), order: ["x", "y", VIRAL] }).success).toBe(false);
  });
});
