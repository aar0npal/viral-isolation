import { expect, test } from "bun:test";
import type { LogEntry } from "../engine";
import { brag, squaresOf } from "./summary";

const log: LogEntry[] = [
  { id: 1, round: 1, type: "round" },
  { id: 2, round: 2, type: "house", player: "a", house: 3, found: "keycard" },
  { id: 3, round: 2, type: "infect", player: "b", by: "bite" },
  { id: 4, round: 3, type: "item", player: "a", item: "cure", target: "b" },
  { id: 5, round: 4, type: "escape", player: "a" },
];

test("each round shows its loudest moment", () => {
  expect(squaresOf({ log, round: 4 })).toBe("⬜🟥🟩🟦");
});

test("bragging says who won, and leaves out squares that older records lack", () => {
  const game = { role: "survivor", won: true, rounds: 4, medals: [] } as const;
  expect(brag({ ...game, medals: [], squares: "⬜🟥🟩🟦" })).toBe("Viral Isolation\nI escaped in 4 rounds.\n⬜🟥🟩🟦");
  expect(brag({ ...game, medals: [], role: "viral", won: false }, "Monday")).toBe(
    "Monday\nThey got away from me after 4 rounds.",
  );
});
