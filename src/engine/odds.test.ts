import { expect, test } from "bun:test";
import { chanceToRoll } from "./odds";

test("two dice", () => {
  expect(chanceToRoll(2, 2)).toBe(1);
  expect(chanceToRoll(7, 2)).toBeCloseTo(21 / 36);
  expect(chanceToRoll(12, 2)).toBeCloseTo(1 / 36);
  expect(chanceToRoll(13, 2)).toBe(0);
});

test("a third die helps", () => {
  expect(chanceToRoll(10, 3)).toBeGreaterThan(chanceToRoll(10, 2));
  expect(chanceToRoll(18, 3)).toBeCloseTo(1 / 216);
});
