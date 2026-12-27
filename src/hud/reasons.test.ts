import { describe, expect, test } from "bun:test";
import type { GameState, ItemId, Survivor, Viral } from "../engine";
import { canUse, createGame, ITEM_IDS, routes, SKILL_IDS, viewFor } from "../engine";
import { MAPS } from "../board/board";
import { whyNotCard, whyNotNode, whyNotSkill } from "./reasons";

const seats = ["a", "b", "z"].map((id) => ({
  id,
  name: id.toUpperCase(),
  role: id === "z" ? ("viral" as const) : ("survivor" as const),
  look: 1,
  bot: false,
}));

/** It is A's turn on d1, a quiet road. */
function setup(a: Partial<Survivor> = {}, patch: Partial<GameState> = {}) {
  const state = createGame(seats, 1);
  state.turn = state.order.indexOf("a");
  Object.assign(state.players.a!, { pos: "d1", ...a });
  Object.assign(state.players.b!, { pos: "o4" });
  Object.assign(state.players.z!, { pos: "v" });
  Object.assign(state, patch);
  const view = viewFor(state, "a");
  return { view, me: view.players.a as Survivor };
}
const moving = (steps: number, trail = ["d1"]) => ({ phase: { kind: "moving" as const, steps, trail } });
const card = (item: ItemId, a: Partial<Survivor> = {}, patch: Partial<GameState> = {}) => {
  const { view, me } = setup({ items: [item], ...a }, patch);
  expect(canUse(view, item)).toBe(false);
  return whyNotCard(view, me, item);
};
const node = (to: string, a: Partial<Survivor> = {}, patch: Partial<GameState> = moving(5)) => {
  const { view, me } = setup(a, patch);
  return whyNotNode(view, me, to, false);
};

describe("cards", () => {
  test("say what they wait for", () => {
    expect(card("food", {}, moving(3))).toContain("already rolled");
    expect(card("cure")).toContain("Nobody infected");
    expect(card("cure", { infected: true })).toContain("cannot cure yourself");
    expect(card("trap", { infected: true })).toContain("infected cannot use cards");
    expect(card("bat")).toContain("When the Viral attacks");
    expect(card("trap", { pos: "h3" })).toContain("inside a house");
    expect(card("summoner", { pos: "h3" }, { rules: { indoors: false } })).toContain("inside a house");
    expect(card("trap", {}, { obstacles: [{ node: "d1", kind: "trap" }] })).toContain("already lies");
  });

  test("always have a reason", () => {
    for (const item of ITEM_IDS) expect(card(item, {}, moving(3)).length).toBeGreaterThan(10);
  });
});

describe("nodes", () => {
  test("say why nobody can go there", () => {
    expect(node("d2", {}, { phase: { kind: "ready" } })).toContain("Roll the dice");
    expect(node("d1")).toBeNull();
    expect(node("t9")).toBe("Too far. You have 5 steps left.");
    expect(node("d1", { pos: "d2" }, moving(4, ["d1", "d2"]))).toContain("twice");
    expect(node("exit", { pos: "w9", keycards: 0 }, moving(4, ["w9"]))).toContain("locked");
    expect(node("exit", { pos: "w9", keycards: 1, infected: true }, moving(4, ["w9"]))).toContain("infected");
    expect(node("h3", { visited: [3] })).toContain("already searched house 3");
  });

  test("never blame the distance for a node that is close enough", () => {
    for (const { id } of MAPS.village.nodes) {
      const { view, me } = setup({ keycards: 1 }, moving(40));
      if (!routes(view).has(id) && id !== me.pos) expect(whyNotNode(view, me, id, false)).not.toContain("Too far");
    }
  });
});

test("skills name what comes first", () => {
  const viral = createGame(seats, 1).players.z as Viral;
  expect(whyNotSkill({ ...viral, points: 9 }, "tank", true)).toBe("Learn Mind's Eye first.");
  expect(whyNotSkill({ ...viral, points: 1 }, "mindsEye", true)).toContain("you have 1");
  for (const skill of SKILL_IDS) expect(whyNotSkill(viral, skill, false)).toContain("before you roll");
});
