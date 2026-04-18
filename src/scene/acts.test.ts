import { expect, test } from "bun:test";
import type { LogEntry } from "../engine";
import type { Act } from "./acts";
import { ACT_SECONDS, actsFor, pose } from "./acts";

const entry = (rest: object) => ({ id: 1, round: 1, ...rest }) as LogEntry;

test("a bite moves the Viral and its victim, vomit only the victim", () => {
  expect(actsFor(entry({ type: "infect", player: "a", by: "bite" }), "z")).toEqual([
    { who: "z", act: "lunge" },
    { who: "a", act: "hurt" },
  ]);
  expect(actsFor(entry({ type: "infect", player: "a", by: "vomit" }), "z")).toEqual([{ who: "a", act: "hurt" }]);
});

test("every act starts and ends in the resting pose", () => {
  for (const act of Object.keys(ACT_SECONDS) as Act[]) {
    for (const t of [0, 1]) {
      const { lean, hop, spin, grow } = pose(act, t);
      expect(lean).toBeCloseTo(0);
      expect(hop).toBeCloseTo(0);
      expect(Math.cos(spin)).toBeCloseTo(1);
      expect(grow).toBeCloseTo(1);
    }
  }
});
