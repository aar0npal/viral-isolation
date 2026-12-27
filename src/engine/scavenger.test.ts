import { describe, expect, test } from "bun:test";
import { houseNode, linksFrom } from "../board/board";
import type { GameState, HouseRules, ItemId, Seat, Survivor } from "./index";
import {
  applyAction,
  canSniff,
  chanceOfVisit,
  chooseAction,
  createGame,
  scentSteps,
  STANDARD,
  viewFor,
  viral,
} from "./index";

const SEATS: Seat[] = [
  { id: "a", name: "A", role: "survivor", look: 1, bot: false },
  { id: "b", name: "B", role: "survivor", look: 2, bot: true },
  { id: "z", name: "Z", role: "viral", look: 1, bot: true },
];
const HOUSE = 3;
const door = linksFrom(houseNode("village", HOUSE).id)[0]!.to;

/** An infected survivor at the door of a house, about to move. */
function atTheDoor(card: ItemId, rules: HouseRules = STANDARD) {
  const state = createGame(SEATS, 5, rules);
  state.order = ["a", "b", "z"];
  const me = state.players.a as Survivor;
  Object.assign(me, { pos: door, infected: true, keycardHouse: 9 });
  state.players.b!.pos = "w9";
  (state.players.b as Survivor).keycardHouse = 9;
  state.deck.push(card);
  state.phase = { kind: "moving", steps: 1, trail: [door] };
  return state;
}
const enter = { type: "step", to: houseNode("village", HOUSE).id } as const;
const me = (state: GameState) => state.players.a as Survivor;

describe("scavenging", () => {
  test("the infected search houses, and keep what they find for others", () => {
    const after = applyAction(atTheDoor("bat"), "a", enter);
    expect(me(after)).toMatchObject({ items: ["bat"], infected: true, visited: [HOUSE] });
  });

  test("a cure on the shelf heals whoever finds it, and leaves no card behind", () => {
    const after = applyAction(atTheDoor("cure"), "a", enter);
    expect(me(after)).toMatchObject({ items: [], infected: false, immuneRound: 1, cures: 0 });
    expect(after.discard).toEqual(["cure"]);
    expect(after.log).toContainEqual(expect.objectContaining({ type: "house", player: "a", found: "cure" }));
  });

  test("a healthy survivor keeps the cure", () => {
    const state = atTheDoor("cure");
    me(state).infected = false;
    expect(me(applyAction(state, "a", enter)).items).toEqual(["cure"]);
  });

  test("the printed rules keep them out, and so do games from before", () => {
    for (const rules of [{}, { scavenger: false }])
      expect(() => applyAction(atTheDoor("bat", rules), "a", enter)).toThrow("You cannot go there.");
  });
});

/** An infected survivor at the start of their turn. */
function ready(rules: HouseRules = STANDARD) {
  const state = atTheDoor("bat", rules);
  state.phase = { kind: "ready" };
  return state;
}
const sniff = (state: GameState) => applyAction(state, "a", { type: "sniff" });

describe("sniffing", () => {
  test("tells the survivors the dice that the Viral then rolls", () => {
    let state = sniff(ready());
    const dice = state.scent!;
    expect(dice).toHaveLength(2);
    state.turn = 2;
    expect(scentSteps(state)).toBe(dice[0]! + dice[1]!);
    state = applyAction(state, "z", { type: "roll" });
    expect(state.log.findLast((entry) => entry.type === "roll")).toMatchObject({ dice });
    expect(state.scent).toBeNull();
  });

  test("an extra die is still a surprise", () => {
    const state = sniff(ready());
    const dice = state.scent!;
    state.turn = 2;
    viral(state).rats = 1;
    const rolled = applyAction(applyAction(state, "z", { type: "eat-rat" }), "z", { type: "roll" });
    const last = rolled.log.findLast((entry) => entry.type === "roll")!;
    expect(last.dice.slice(0, 2)).toEqual(dice);
    expect(last.dice).toHaveLength(3);
  });

  test("the scent is gone when the Viral stays put", () => {
    const state = sniff(ready());
    state.turn = 2;
    const after = applyAction(state, "z", { type: "skip" });
    if (after.order[after.turn] !== "z") expect(after.scent).toBeNull();
  });

  test("works every other round, and only for the infected", () => {
    const state = sniff(ready());
    state.scent = null;
    expect(() => sniff(state)).toThrow();
    state.round = 2;
    expect(canSniff(state, me(state))).toBe(false);
    state.round = 3;
    expect(canSniff(state, me(state))).toBe(true);
    me(state).infected = false;
    expect(canSniff(state, me(state))).toBe(false);
    expect(canSniff(ready({}), me(ready({})))).toBe(false);
  });

  test("the Viral and those who only watch never learn the number", () => {
    const state = sniff(ready());
    expect(viewFor(state, "a").scent).toEqual(state.scent!);
    expect(viewFor(state, "b").scent).toEqual(state.scent!);
    expect(viewFor(state, "z").scent).toBeNull();
    expect(viewFor(state, null).scent).toBeNull();
  });

  test("leaves no doubt about who is in reach", () => {
    const state = sniff(ready());
    state.scent = [1, 1];
    const { pos } = viral(state);
    const next = linksFrom(pos).find((link) => link.kind === "path")!.to;
    expect(chanceOfVisit(state, next)).toBe(1);
    expect(chanceOfVisit(state, "w9")).toBe(0);
    state.rain = "a";
    expect(scentSteps(state)).toBe(1);
  });

  test("shows the Viral to everybody in the dark", () => {
    const state = ready({ ...STANDARD, dark: true });
    expect(viewFor(state, "b").viralHidden).toBe(true);
    expect(viewFor(sniff(state), "b").viralHidden).toBe(false);
  });
});

describe("an infected bot", () => {
  test("sniffs first", () => {
    expect(chooseAction(ready(), "a")).toEqual({ type: "sniff" });
  });

  test("looks into the house next to it", () => {
    expect(chooseAction(atTheDoor("bat"), "a")).toEqual(enter);
  });

  test("gives everything useful to a friend", () => {
    const state = atTheDoor("bat");
    me(state).items = ["trap", "bat"];
    state.players.b!.pos = door;
    expect(chooseAction(state, "a")).toEqual({ type: "give", target: "b", what: "bat" });
  });
});
