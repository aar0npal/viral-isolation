import { expect, test } from "bun:test";
import { shakeDetector } from "./shake";

const jolt = (timeStamp: number, x = 20) => ({ timeStamp, acceleration: { x, y: 0, z: 0 } });

test("three hard jolts close together are one shake", () => {
  let shakes = 0;
  const detect = shakeDetector(() => shakes++);
  for (const at of [0, 200, 400, 600, 800, 1000]) detect(jolt(at));
  expect(shakes).toBe(1);
  for (const at of [3000, 3200, 3400]) detect(jolt(at));
  expect(shakes).toBe(2);
});

test("walking and single bumps roll nothing", () => {
  let shakes = 0;
  const detect = shakeDetector(() => shakes++);
  for (let at = 0; at < 5000; at += 100) detect(jolt(at, 6));
  for (const at of [6000, 8000, 10000]) detect(jolt(at));
  detect({ timeStamp: 11000, acceleration: null });
  expect(shakes).toBe(0);
});
