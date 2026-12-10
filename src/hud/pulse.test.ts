import { expect, test } from "bun:test";
import type { LogEntry } from "../engine";
import { pulseFor } from "./pulse";

const entry = (rest: object) => ({ id: 1, round: 1, ...rest }) as LogEntry;

test("a phone buzzes for what happens to its owner only", () => {
  const turn = entry({ type: "turn", player: "a" });
  expect(pulseFor(turn, "a")).not.toBeNull();
  expect(pulseFor(turn, "b")).toBeNull();
  expect(pulseFor(turn, null)).toBeNull();
});

test("a gift buzzes for who gets it, not for who gives it", () => {
  const gift = entry({ type: "give", player: "a", target: "b", what: "cure" });
  expect(pulseFor(gift, "a")).toBeNull();
  expect(pulseFor(gift, "b")).not.toBeNull();
});

test("the keycard feels different from a bite", () => {
  const found = pulseFor(entry({ type: "house", player: "a", house: 3, found: "keycard" }), "a");
  const bitten = pulseFor(entry({ type: "infect", player: "a", by: "bite" }), "a");
  expect(found).not.toEqual(bitten);
  expect(pulseFor(entry({ type: "house", player: "a", house: 3, found: "nothing" }), "a")).toBeNull();
});
