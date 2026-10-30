import { expect, test } from "bun:test";
import { heldKeys } from "./gamepad";

const pad = (pressed: number[], axes: number[] = [0, 0]) => ({
  buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: pressed.includes(i), touched: false, value: 0 })),
  axes,
});

test("buttons stand for keys", () => {
  expect([...heldKeys(pad([0, 12]))]).toEqual(["Enter", "ArrowUp"]);
  expect(heldKeys(pad([9])).size).toBe(0);
});

test("a resting stick presses nothing", () => {
  expect(heldKeys(pad([], [0.1, -0.2])).size).toBe(0);
  expect([...heldKeys(pad([], [-0.9, 0.2]))]).toEqual(["ArrowLeft"]);
  expect([...heldKeys(pad([], [0.7, -0.7]))]).toEqual(["E"]);
});
