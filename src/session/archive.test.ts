import { expect, test } from "bun:test";
import { trim } from "./archive";

const games = (kept: string) => [...kept].map((mark, i) => ({ id: i, kept: mark === "k" }));

test("old games make room for new ones, but kept games stay", () => {
  expect(trim(games("..k.k"), 3).map((game) => game.id)).toEqual([0, 2, 4]);
});

test("kept games go last when there is no room at all", () => {
  expect(trim(games("kkk"), 2).map((game) => game.id)).toEqual([0, 1]);
});
