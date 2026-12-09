import { describe, expect, test } from "bun:test";
import type { GameState, LogEntry, Seat, Survivor } from "../engine";
import { createGame, viewFor } from "../engine";
import { MEDALS, medalsFor } from "./medals";

const seats: Seat[] = [
  { id: "a", name: "A", role: "survivor", look: 1, bot: false },
  { id: "b", name: "B", role: "survivor", look: 2, bot: true },
  { id: "z", name: "Z", role: "viral", look: 1, bot: true },
];

function finished(winner: "survivors" | "viral", change: (state: GameState, me: Survivor) => void, viewer = "a") {
  const state = createGame(seats, 1);
  state.phase = { kind: "over", winner };
  change(state, state.players.a as Survivor);
  return medalsFor(viewFor(state, viewer));
}
const say = (state: GameState, entry: object) => state.log.push({ id: 99, round: 5, ...entry } as LogEntry);

describe("medals", () => {
  test("ids are unique", () => {
    expect(new Set(MEDALS.map((medal) => medal.id)).size).toBe(MEDALS.length);
  });

  test("a clean, quick escape", () => {
    const earned = finished("survivors", (state, me) => {
      me.escaped = true;
      say(state, { type: "escape", player: "a" });
    });
    expect(earned).toEqual(["clean", "runner", "first"]);
  });

  test("being bitten trades one medal for another", () => {
    const earned = finished("survivors", (state, me) => {
      me.escaped = true;
      say(state, { type: "infect", player: "a", by: "bite" });
    });
    expect(earned).toEqual(["back"]);
  });

  test("the Viral earns its own", () => {
    expect(finished("viral", () => {}, "z")).toEqual(["outbreak", "swift"]);
  });

  test("the dark has a medal for each side", () => {
    const dark = (state: GameState) => {
      state.rules = { dark: true };
    };
    const out = finished("survivors", (state, me) => {
      dark(state);
      me.escaped = true;
    });
    expect(out).toContain("owl");
    expect(finished("viral", dark, "z")).toContain("ghost");
  });

  test("small feats count even in a lost game", () => {
    const earned = finished("viral", (state) => {
      for (let house = 1; house <= 5; house++) say(state, { type: "house", player: "a", house, found: "item" });
      say(state, { type: "roll", player: "a", dice: [6, 6], steps: 12 });
      say(state, { type: "roll", player: "b", dice: [6, 6], steps: 12 });
    });
    expect(earned).toEqual(["packrat", "sprint"]);
  });

  test("losing quietly earns nothing", () => {
    expect(finished("viral", () => {})).toEqual([]);
  });
});
