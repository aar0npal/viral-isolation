import { expect, test } from "bun:test";
import { ring, wind } from "./clock";

test("a clock runs on while the same person thinks, and starts again for the next one", () => {
  const clock = wind(null, "ann", 60, 1000);
  expect(clock).toEqual({ who: "ann", at: 61_000 });
  expect(wind(clock, "ann", 60, 30_000)).toBe(clock);
  expect(wind(clock, "ben", 60, 30_000)).toEqual({ who: "ben", at: 90_000 });
});

test("nobody to wait for, or no limit, means no clock", () => {
  expect(wind({ who: "ann", at: 5 }, undefined, 60, 0)).toBeNull();
  expect(wind(null, "ann", 0, 0)).toBeNull();
});

test("a bot steps in when time runs out, and stays for the turn", () => {
  const clock = wind(null, "ann", 60, 0);
  expect(ring(clock, 59_999)).toBe(clock);
  const asleep = ring(clock, 60_000);
  expect(asleep).toEqual({ who: "ann", at: null });
  expect(wind(asleep, "ann", 60, 70_000)).toBe(asleep);
  expect(ring(asleep, 99_000)).toBe(asleep);
});
