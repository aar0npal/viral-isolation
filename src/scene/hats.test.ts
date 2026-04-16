import { expect, test } from "bun:test";
import { MEDALS } from "../session/medals";
import { HATS, hatGeometry } from "./hats";

test("every locked hat has a medal that opens it, and no medal opens two", () => {
  const needed = HATS.flatMap((hat) => hat.medal ?? []);
  const known = new Set(MEDALS.map((medal) => medal.id));
  expect(needed.filter((id) => !known.has(id))).toEqual([]);
  expect(new Set(needed).size).toBe(needed.length);
});

test("hats sit on the head, not in it or above it", () => {
  for (const { id } of HATS) {
    const hat = hatGeometry(id)!;
    hat.computeBoundingBox();
    const { min, max } = hat.boundingBox!;
    expect(max.y).toBeGreaterThan(0.6);
    expect(min.y).toBeLessThan(0.85);
    expect(Math.max(max.x, max.z, -min.x, -min.z)).toBeLessThan(0.62);
  }
});

test("an unknown hat is no hat", () => {
  expect(hatGeometry("fez")).toBeNull();
  expect(hatGeometry(undefined)).toBeNull();
});
