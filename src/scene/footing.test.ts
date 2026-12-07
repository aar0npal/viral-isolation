import { afterEach, expect, test } from "bun:test";
import { footstep } from "./footing";
import { snow } from "./wind";

afterEach(() => void (snow.value = 0));

test("bridges sound like wood in any weather, and the ground changes with the snow", () => {
  expect(footstep("d1")).toBe("step");
  snow.value = 1;
  expect(footstep("d1")).toBe("step-snow");
  expect(footstep("d7")).toBe("step-wood");
});
