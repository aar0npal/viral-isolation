import { expect, test } from "bun:test";
import type { GameState, LogEntry } from "../engine";
import { readingTime } from "./reading";

const state = { players: { a: { name: "Mara" } } } as unknown as GameState;
const event = { id: 1, round: 1, type: "event", player: "a", event: "earthquake" } as const satisfies LogEntry;
const escape = { id: 2, round: 1, type: "escape", player: "a" } as const satisfies LogEntry;

test("longer messages stay longer", () => {
  expect(readingTime(event, state, "normal")).toBeGreaterThan(readingTime(escape, state, "normal"));
});

test("slow games leave more time, and no message stays for ever", () => {
  expect(readingTime(event, state, "calm")).toBeGreaterThan(readingTime(event, state, "fast"));
  expect(readingTime(event, state, "calm")).toBeLessThanOrEqual(6500);
});
