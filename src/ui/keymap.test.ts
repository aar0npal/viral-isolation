import { expect, test } from "bun:test";
import { keyFor, mayBind, rebind, SHORTCUT_NAMES } from "./keymap";

test("no two shortcuts share a key", () => {
  expect(new Set(SHORTCUT_NAMES.map((name) => keyFor(name, {}))).size).toBe(SHORTCUT_NAMES.length);
});

test("a taken key swaps places with the old one", () => {
  const chosen = rebind("roll", "W", {});
  expect(keyFor("roll", chosen)).toBe("W");
  expect(keyFor("up", chosen)).toBe("R");
});

test("going back to the usual key leaves nothing to remember", () => {
  expect(rebind("roll", "R", rebind("roll", "G", {}))).toEqual({});
});

test("cards, arrows and combinations stay as they are", () => {
  expect(["G", "Space", ";"].every(mayBind)).toBe(true);
  expect(["1", "ArrowUp", "Escape", "Mod+S"].some(mayBind)).toBe(false);
});
