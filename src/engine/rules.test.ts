import { describe, expect, test } from "bun:test";
import type { NodeId } from "../board/board";
import type { Action, EventId, GameState, ItemId, Phase, Seat, Survivor, Viral } from "./index";
import { applyAction, createGame, EVENT_INFO, legalSteps, pushTargets, RuleError, spitTargets, viewFor } from "./index";

/*
 * Rules from the game design document. States are set up by hand on real board nodes:
 * n1-v-n2-n3 is a straight road, n4 a purple node next to v, h8 a house next to g8.
 */

interface Setup {
  survivors?: number;
  a?: Partial<Survivor>;
  b?: Partial<Survivor>;
  c?: Partial<Survivor>;
  d?: Partial<Survivor>;
  z?: Partial<Viral>;
  turn?: "a" | "b" | "c" | "d" | "z";
  state?: Partial<GameState>;
}

function setup({ survivors = 3, turn = "a", state: patch, ...players }: Setup): GameState {
  const ids = ["a", "b", "c", "d"].slice(0, survivors);
  const seats: Seat[] = ids.map((id, i) => ({ id, name: id, role: "survivor", look: i + 1, bot: false }));
  seats.push({ id: "z", name: "z", role: "viral", look: 1, bot: false });
  const state = createGame(seats, 1);
  state.order = [...ids, "z"];
  state.turn = state.order.indexOf(turn);
  // Park everyone far from the action, off event nodes.
  const parking: Record<string, NodeId> = { a: "d1", b: "o4", c: "t9", d: "k3", z: "v" };
  for (const id of state.order) {
    Object.assign(state.players[id]!, { pos: parking[id] }, players[id as "a"]);
  }
  return Object.assign(state, patch);
}

const moving = (from: NodeId, steps: number): { phase: Phase } => ({ phase: { kind: "moving", steps, trail: [from] } });
const act = (state: GameState, by: string, ...actions: Action[]) =>
  actions.reduce((next, action) => applyAction(next, by, action), state);
const survivor = (state: GameState, id: string) => state.players[id] as Survivor;
const viral = (state: GameState) => state.players.z as Viral;
const lastRoll = (state: GameState) => state.log.findLast((entry) => entry.type === "roll")!;
const eventIn = (state: GameState) => state.log.findLast((entry) => entry.type === "event")?.event;

/** Tries dice seeds until `run` produces the wanted event. */
function withEvent(event: EventId, run: (rng: number) => GameState): GameState {
  for (let rng = 0; rng < 500; rng++) {
    const result = run(rng);
    if (eventIn(result) === event) return result;
  }
  throw new Error(`No seed produced ${EVENT_INFO[event].name}`);
}

describe("movement", () => {
  test("survivors roll 2 dice, the infected roll 1", () => {
    expect(lastRoll(act(setup({}), "a", { type: "roll" })).dice).toHaveLength(2);
    expect(lastRoll(act(setup({ a: { infected: true } }), "a", { type: "roll" })).dice).toHaveLength(1);
  });

  test("you cannot step back onto a node, or end with steps left", () => {
    const state = act(setup({ state: moving("d1", 4) }), "a", { type: "step", to: "d2" });
    expect(legalSteps(state).map((link) => link.to)).toEqual(["d3"]);
    expect(() => act(state, "a", { type: "end" })).toThrow(RuleError);
  });

  test("houses and ladders use up every step, a boat costs one", () => {
    const house = act(setup({ a: { pos: "g8" }, state: moving("g8", 9) }), "a", { type: "step", to: "h8" });
    expect(house.turn).toBe(1);
    const ladder = act(setup({ a: { pos: "b2" }, state: moving("b2", 9) }), "a", { type: "step", to: "c1" });
    expect(ladder.turn).toBe(1);
    const boat = act(setup({ a: { pos: "j6" }, state: moving("j6", 9) }), "a", { type: "step", to: "o1" });
    expect(boat.phase).toMatchObject({ kind: "moving", steps: 8 });
  });

  test("cliffs are one-way for survivors, and only Pathfinder climbs them", () => {
    const reach = (state: GameState) => legalSteps(state).map((link) => link.to);
    expect(reach(setup({ a: { pos: "c9" }, state: moving("c9", 3) }))).toContain("g5");
    expect(reach(setup({ a: { pos: "g5" }, state: moving("g5", 3) }))).not.toContain("c9");
    expect(reach(setup({ turn: "z", z: { pos: "g5" }, state: moving("g5", 3) }))).not.toContain("c9");
    const climber = setup({ turn: "z", z: { pos: "g5", skills: ["pathfinder"] }, state: moving("g5", 3) });
    expect(reach(climber)).toContain("c9");
  });

  test("a house can be searched once per survivor", () => {
    const visited = setup({ a: { pos: "g8", visited: [8] }, state: moving("g8", 3) });
    expect(legalSteps(visited).map((link) => link.to)).not.toContain("h8");
  });

  test("acting out of turn is refused", () => {
    expect(() => act(setup({}), "b", { type: "roll" })).toThrow("not your turn");
  });
});

describe("skipping", () => {
  test("is allowed every other round", () => {
    expect(() => act(setup({ a: { lastSkip: 1 }, state: { round: 2 } }), "a", { type: "skip" })).toThrow(RuleError);
    expect(() => act(setup({ a: { lastSkip: 1 }, state: { round: 3 } }), "a", { type: "skip" })).not.toThrow();
  });

  test("panic forces 5 steps", () => {
    const state = withEvent("panic", (rng) => act(setup({ state: { rng } }), "a", { type: "skip" }));
    expect(state.phase).toMatchObject({ kind: "moving", steps: 5 });
  });

  test("cramps cost one die on the next roll", () => {
    const state = withEvent("cramps", (rng) => act(setup({ state: { rng } }), "a", { type: "skip" }));
    expect(survivor(state, "a").cramped).toBe(true);
    const later = act({ ...state, turn: 0, phase: { kind: "ready" } }, "a", { type: "roll" });
    expect(lastRoll(later).dice).toHaveLength(1);
    expect(survivor(later, "a").cramped).toBe(false);
  });

  test("lucky day draws from the discard pile", () => {
    const state = withEvent("lucky", (rng) => act(setup({ state: { rng, discard: ["bat"] } }), "a", { type: "skip" }));
    expect(survivor(state, "a").items).toEqual(["bat"]);
    expect(state.discard).toEqual([]);
  });

  test("the Viral keeps at most 2 rats, and each adds a die", () => {
    const state = withEvent("rat", (rng) =>
      act(setup({ turn: "z", z: { rats: 2 }, state: { rng } }), "z", { type: "skip" }),
    );
    expect(viral(state).rats).toBe(2);
    const fed = act(setup({ turn: "z", z: { rats: 1 } }), "z", { type: "eat-rat" }, { type: "roll" });
    expect(lastRoll(fed).dice).toHaveLength(3);
  });
});

describe("items", () => {
  const use = (item: ItemId, target?: string): Action => ({ type: "use", item, ...(target && { target }) });

  test("adrenaline doubles the roll, food adds a die", () => {
    const fast = act(setup({ a: { items: ["adrenaline"] } }), "a", use("adrenaline"), { type: "roll" });
    const { dice, steps } = lastRoll(fast);
    expect(steps).toBe(dice.reduce((a, b) => a + b) * 2);
    const fed = act(setup({ a: { items: ["food"] } }), "a", use("food"), { type: "roll" });
    expect(lastRoll(fed).dice).toHaveLength(3);
  });

  test("the infected cannot use items", () => {
    expect(() => act(setup({ a: { items: ["food"], infected: true } }), "a", use("food"))).toThrow(RuleError);
  });

  test("swapper trades places, but never with someone in a house", () => {
    const state = act(setup({ a: { items: ["swapper"] } }), "a", use("swapper", "b"));
    expect([survivor(state, "a").pos, survivor(state, "b").pos]).toEqual(["o4", "d1"]);
    const hidden = setup({ a: { items: ["swapper"] }, b: { pos: "h8" } });
    expect(() => act(hidden, "a", use("swapper", "b"))).toThrow(RuleError);
  });

  test("summoner reaches into houses, and works from one unless the table plays by the book", () => {
    const state = act(setup({ a: { items: ["summoner"] }, b: { pos: "h8" } }), "a", use("summoner", "b"));
    expect(survivor(state, "b").pos).toBe("d1");
    const inside = setup({ a: { items: ["summoner", "cure"], pos: "h8" }, b: { infected: true } });
    const cured = act(inside, "a", use("summoner", "b"), { type: "cure", target: "b" });
    expect(survivor(cured, "b")).toMatchObject({ pos: "h8", infected: false, visited: [] });
    const strict = { ...inside, rules: { indoors: false } };
    expect(() => act(strict, "a", use("summoner", "b"))).toThrow(RuleError);
  });

  test("keycards come only from your own house, not from the deck", () => {
    const enter = (keycardHouse: number) =>
      act(setup({ a: { pos: "g8", keycardHouse }, state: moving("g8", 3) }), "a", { type: "step", to: "h8" });
    expect(survivor(enter(8), "a")).toMatchObject({ keycards: 1, items: [] });
    expect(survivor(enter(9), "a").keycards).toBe(0);
    expect(survivor(enter(9), "a").items).toHaveLength(1);
  });

  test("a sixth item forces a discard", () => {
    const items: ItemId[] = ["food", "food", "food", "food", "food"];
    const full = act(setup({ a: { pos: "g8", items, keycardHouse: 1 }, state: moving("g8", 3) }), "a", {
      type: "step",
      to: "h8",
    });
    expect(full.phase.kind).toBe("discard");
    const done = act(full, "a", { type: "discard", item: "food" });
    expect(survivor(done, "a").items).toHaveLength(5);
    expect(done.turn).toBe(1);
  });

  test("survivors trade only on the same node", () => {
    const give: Action = { type: "give", target: "b", what: "keycard" };
    const together = act(setup({ a: { pos: "o4", keycards: 1 } }), "a", give);
    expect([survivor(together, "a").keycards, survivor(together, "b").keycards]).toEqual([0, 1]);
    expect(() => act(setup({ a: { keycards: 1 } }), "a", give)).toThrow(RuleError);
  });
});

describe("cures", () => {
  const healing = () => setup({ a: { pos: "o4", items: ["cure"] }, b: { infected: true }, state: moving("o4", 3) });

  test("cure the patient, make them immune this round, and restart the turn", () => {
    const state = act(healing(), "a", { type: "cure", target: "b" });
    expect(survivor(state, "b")).toMatchObject({ infected: false, immuneRound: state.round });
    expect(state.phase.kind).toBe("ready");
    expect(state.turn).toBe(0);
  });

  test("immunity stops a bite this round, and ends with it", () => {
    const meet = (immuneRound: number) =>
      act(setup({ turn: "z", b: { pos: "n2", immuneRound }, state: { ...moving("v", 2), round: 3 } }), "z", {
        type: "step",
        to: "n2",
      });
    expect(survivor(meet(3), "b").infected).toBe(false);
    expect(survivor(meet(2), "b").infected).toBe(true);
  });
});

describe("bites", () => {
  const attack = (extra: Setup = {}) =>
    act(setup({ turn: "z", b: { pos: "n2", items: ["pan"] }, state: moving("v", 5), ...extra }), "z", {
      type: "step",
      to: "n2",
    });

  test("an unarmed survivor is infected, ending the turn and paying 2 points", () => {
    const state = attack({ b: { pos: "n2" } });
    expect(survivor(state, "b").infected).toBe(true);
    expect(viral(state)).toMatchObject({ points: 2, infections: 1 });
    expect(state.round).toBe(2);
  });

  test("the survivor may decline to use a weapon", () => {
    const state = act(attack(), "b", { type: "defend", player: "b", item: null });
    expect(survivor(state, "b").infected).toBe(true);
    expect(survivor(state, "b").items).toEqual(["pan"]);
  });

  test("a pan pushes 1 node and a bat 3, away from houses", () => {
    const pan = act(attack(), "b", { type: "defend", player: "b", item: "pan" });
    expect(pushTargets(pan).toSorted()).toEqual(["n3", "v"]);
    const pushed = act(pan, "b", { type: "push", to: "n3" });
    expect(viral(pushed).pos).toBe("n3");
    expect(survivor(pushed, "b").infected).toBe(false);
    const bat = act(attack({ b: { pos: "n2", items: ["bat"] } }), "b", { type: "defend", player: "b", item: "bat" });
    // Through v to n5-n6, n4-m1 or n1-g6, or up the ladder past n3, which uses the whole push.
    expect(pushTargets(bat).toSorted()).toEqual(["g6", "m1", "n6", "w5"]);
  });

  test("one weapon protects everyone on the node", () => {
    const blocked = act(
      attack({ c: { pos: "n2" } }),
      "b",
      { type: "defend", player: "b", item: "pan" },
      { type: "push", to: "v" },
    );
    expect(survivor(blocked, "c").infected).toBe(false);
  });

  test("two unarmed survivors on a node are both infected", () => {
    const state = attack({ b: { pos: "n2" }, c: { pos: "n2" } });
    expect(viral(state)).toMatchObject({ points: 4, infections: 2 });
  });

  test("a survivor who fights off the Viral keeps walking", () => {
    const met = act(
      setup({ a: { pos: "n3", items: ["pan"] }, z: { pos: "n2" }, state: moving("n3", 4) }),
      "a",
      { type: "step", to: "n2" },
      { type: "defend", player: "a", item: "pan" },
      { type: "push", to: "v" },
    );
    expect(met.phase).toMatchObject({ kind: "moving", steps: 3 });
    // Shielded for the rest of the turn, so walking into it again is safe.
    const again = act(met, "a", { type: "step", to: "v" });
    expect(survivor(again, "a").infected).toBe(false);
  });
});

describe("viral skills", () => {
  test("cost 3 points and need the skill before them", () => {
    const state = setup({ turn: "z", z: { points: 5 } });
    expect(() => act(state, "z", { type: "learn", skill: "tank" })).toThrow(RuleError);
    expect(viral(act(state, "z", { type: "learn", skill: "mindsEye" })).points).toBe(2);
    const almost = setup({ turn: "z", z: { points: 3, skills: ["mindsEye", "tank", "onslaught"] } });
    expect(() => act(almost, "z", { type: "learn", skill: "apex" })).toThrow(RuleError);
  });

  test("tank shrugs off one weapon per turn, so a second weapon still works", () => {
    const attacked = act(
      setup({
        turn: "z",
        z: { skills: ["mindsEye", "tank"] },
        b: { pos: "n2", items: ["pan", "bat"] },
        state: moving("v", 5),
      }),
      "z",
      { type: "step", to: "n2" },
    );
    const first = act(attacked, "b", { type: "defend", player: "b", item: "pan" });
    expect(first.phase).toMatchObject({ kind: "defend", waiting: ["b"] });
    const second = act(first, "b", { type: "defend", player: "b", item: "bat" });
    expect(second.phase).toMatchObject({ kind: "push", distance: 3 });
  });

  test("onslaught gives one extra turn per round after an attack, even a blocked one", () => {
    const skills: Viral["skills"] = ["mindsEye", "tank", "onslaught"];
    const blocked = act(
      act(
        setup({
          turn: "z",
          z: { skills },
          b: { pos: "n2", items: ["pan"] },
          state: { ...moving("v", 5), flags: { ...setup({}).flags, tanked: true } },
        }),
        "z",
        { type: "step", to: "n2" },
      ),
      "b",
      { type: "defend", player: "b", item: "pan" },
      { type: "push", to: "v" },
    );
    expect(blocked.order[blocked.turn]).toBe("z");
    expect(blocked.phase.kind).toBe("ready");
    expect(viral(blocked).points).toBe(0);
    const second = act({ ...blocked, ...moving("v", 1) }, "z", { type: "step", to: "n1" });
    expect(second.round).toBe(2);
  });

  test("agility adds a die", () => {
    const state = act(setup({ turn: "z", z: { skills: ["pathfinder", "acidReflux", "agility"] } }), "z", {
      type: "roll",
    });
    expect(lastRoll(state).dice).toHaveLength(3);
  });

  test("apex enters houses and kills, even the infected", () => {
    const state = act(
      setup({
        turn: "z",
        z: { pos: "g8", skills: ["apex"] },
        b: { pos: "h8", infected: true },
        state: moving("g8", 5),
      }),
      "z",
      { type: "step", to: "h8" },
    );
    expect(survivor(state, "b").dead).toBe(true);
    expect(viral(state)).toMatchObject({ kills: 1, points: 0 });
  });

  test("without apex, houses are safe and the infected are left alone", () => {
    const outside = setup({ turn: "z", z: { pos: "g8" }, state: moving("g8", 5) });
    expect(legalSteps(outside).map((link) => link.to)).toEqual(["g7"]);
    const passing = act(setup({ turn: "z", b: { pos: "n2", infected: true }, state: moving("v", 3) }), "z", {
      type: "step",
      to: "n2",
    });
    expect(passing.phase).toMatchObject({ kind: "moving", steps: 2 });
  });
});

describe("vomit, traps and debris on the path", () => {
  const spitter = (extra: Setup = {}) => setup({ turn: "z", z: { skills: ["pathfinder", "acidReflux"] }, ...extra });

  test("vomit goes on a free neighbour, never a house, and only one exists", () => {
    const state = spitter({
      state: {
        obstacles: [
          { node: "o2", kind: "vomit" },
          { node: "n1", kind: "trap" },
        ],
      },
    });
    expect(spitTargets(state).toSorted()).toEqual(["n1", "n2", "n4", "n5"]);
    const spat = act(state, "z", { type: "spit", node: "n1" });
    expect(spat.obstacles).toEqual([{ node: "n1", kind: "vomit" }]);
    expect(() => act(spat, "z", { type: "spit", node: "n2" })).toThrow(RuleError);
    expect(spitTargets(spitter({ z: { pos: "g8" } }))).toEqual(["g7"]);
  });

  test("vomit infects even an armed survivor, then disappears", () => {
    const state = act(
      setup({
        a: { pos: "n3", items: ["bat"] },
        z: { pos: "k3" },
        state: { ...moving("n3", 4), obstacles: [{ node: "n2", kind: "vomit" }] },
      }),
      "a",
      { type: "step", to: "n2" },
    );
    expect(survivor(state, "a").infected).toBe(true);
    expect(viral(state).points).toBe(2);
    expect(state.obstacles).toEqual([]);
    expect(state.turn).toBe(1);
  });

  test("a bear trap stops the Viral but not survivors", () => {
    const obstacles: GameState["obstacles"] = [{ node: "n2", kind: "trap" }];
    const caught = act(setup({ turn: "z", state: { ...moving("v", 5), obstacles } }), "z", { type: "step", to: "n2" });
    expect(caught.turn).toBe(0);
    expect(caught.obstacles).toEqual([]);
    const safe = act(setup({ a: { pos: "n3" }, z: { pos: "k3" }, state: { ...moving("n3", 4), obstacles } }), "a", {
      type: "step",
      to: "n2",
    });
    expect(safe.phase).toMatchObject({ steps: 3 });
    expect(safe.obstacles).toEqual(obstacles);
  });

  test("traps cannot be set in a house", () => {
    const state = setup({ a: { pos: "h8", items: ["trap"] } });
    expect(() => act(state, "a", { type: "use", item: "trap" })).toThrow(RuleError);
  });

  test("a boulder stops the healthy, while the infected break through", () => {
    const hit = (infected: boolean) =>
      act(
        setup({
          a: { pos: "n3", infected },
          z: { pos: "k3" },
          state: { ...moving("n3", 4), obstacles: [{ node: "n2", kind: "boulder" }] },
        }),
        "a",
        { type: "step", to: "n2" },
      );
    expect(hit(false).turn).toBe(1);
    expect(hit(true).phase).toMatchObject({ kind: "moving", steps: 3 });
    expect(hit(true).obstacles).toEqual([]);
  });
});

describe("purple nodes", () => {
  // `a` steps d1 -> d2, a purple node on the northern loop.
  const land = (rng: number, extra: Setup = {}) =>
    act(setup({ ...extra, state: { ...moving("d1", 1), rng, ...extra.state } }), "a", { type: "step", to: "d2" });

  test("boulders fall behind you and trees in front", () => {
    expect(withEvent("boulder", land).obstacles).toEqual([{ node: "d1", kind: "boulder" }]);
    expect(withEvent("tree", land).obstacles).toEqual([{ node: "d3", kind: "tree" }]);
  });

  test("debris pushes people onto the event node, which can force an infection", () => {
    const state = withEvent("tree", (rng) => land(rng, { z: { pos: "d3" } }));
    expect(viral(state).pos).toBe("d2");
    expect(survivor(state, "a").infected).toBe(true);
  });

  test("rain halves every roll until its owner finishes their next turn", () => {
    const wet = withEvent("rain", land);
    expect(wet.rain).toBe("a");
    const rolled = act(wet, "b", { type: "roll" });
    const { dice, steps } = lastRoll(rolled);
    expect(steps).toBe(Math.floor(dice.reduce((a, b) => a + b) / 2));
    const lastWetTurn = { ...wet, turn: 0, round: 2, ...moving("d2", 1) };
    expect(act(lastWetTurn, "a", { type: "step", to: "d3" }).rain).toBeNull();
  });

  test("an earthquake shakes everyone out of houses", () => {
    const state = withEvent("earthquake", (rng) => land(rng, { b: { pos: "h8" } }));
    expect(survivor(state, "b").pos).toBe("g8");
  });

  test("nothing triggers if someone or something was already there", () => {
    expect(eventIn(land(1, { b: { pos: "d2" } }))).toBeUndefined();
    expect(eventIn(land(1, { state: { obstacles: [{ node: "d2", kind: "trap" }] } }))).toBeUndefined();
  });
});

describe("the exit", () => {
  const atGate = (a: Partial<Survivor>, state: Partial<GameState> = {}) =>
    setup({ a: { pos: "w9", ...a }, state: { ...moving("w9", 3), ...state } });
  const canLeave = (state: GameState) => legalSteps(state).some((link) => link.to === "exit");

  test("needs a keycard, then stays open for the healthy", () => {
    expect(canLeave(atGate({}))).toBe(false);
    const out = act(atGate({ keycards: 1 }), "a", { type: "step", to: "exit" });
    expect(survivor(out, "a").escaped).toBe(true);
    expect(out.gateOpen).toBe(true);
    expect(canLeave(atGate({}, { gateOpen: true }))).toBe(true);
    expect(canLeave(atGate({ infected: true, keycards: 1 }, { gateOpen: true }))).toBe(false);
  });

  test("the Viral never leaves", () => {
    const state = setup({ turn: "z", z: { pos: "w9" }, state: { ...moving("w9", 3), gateOpen: true } });
    expect(canLeave(state)).toBe(false);
  });
});

describe("rounds and endings", () => {
  test.each([
    [2, 4],
    [3, 7],
    [4, 10],
  ])("with %i survivors, keycards are announced in round %i", (survivors, round) => {
    const endOfRound = (current: number) =>
      act(setup({ survivors, turn: "z", state: { ...moving("v", 1), round: current } }), "z", {
        type: "step",
        to: "n1",
      });
    expect(endOfRound(round - 2).announced).toBe(false);
    const announced = endOfRound(round - 1);
    expect(announced.announced).toBe(true);
    expect(announced.log.some((entry) => entry.type === "announce")).toBe(true);
  });

  test("house rules can read the keycards out at the start, and only then", () => {
    const seats: Seat[] = ["a", "b"].map((id) => ({ id, name: id, role: "survivor", look: 1, bot: false }));
    const state = createGame([...seats, { id: "z", name: "z", role: "viral", look: 1, bot: false }], 1, {
      known: true,
    });
    expect(survivor(viewFor(state, "b"), "a").keycardHouse).toBeGreaterThan(0);
    expect(state.log.map((entry) => entry.id)).toEqual([1, 2, 3]);
    const later = { ...setup({ survivors: 2, turn: "z", state: { ...moving("v", 1), round: 3 } }), announced: true };
    expect(act(later, "z", { type: "step", to: "n1" }).log.some((entry) => entry.type === "announce")).toBe(false);
  });

  test("house rules can keep purple nodes quiet", () => {
    const state = setup({ turn: "z", state: { ...moving("v", 1), rules: { calm: true } } });
    expect(eventIn(state)).toBeUndefined();
    expect(eventIn(act(state, "z", { type: "step", to: "n4" }))).toBeUndefined();
    expect(eventIn(act({ ...state, rules: {} }, "z", { type: "step", to: "n4" }))).toBeDefined();
  });

  const finish = (survivors: number, others: Pick<Setup, "b" | "c" | "d">) =>
    act(setup({ survivors, a: { pos: "w9", keycards: 1 }, ...others, state: moving("w9", 1) }), "a", {
      type: "step",
      to: "exit",
    }).phase;

  test("the Viral needs 3 of 4, or everyone in a smaller game", () => {
    const sick = { infected: true };
    const out = { escaped: true };
    expect(finish(4, { b: sick, c: sick, d: sick })).toEqual({ kind: "over", winner: "viral" });
    expect(finish(4, { b: sick, c: sick, d: out })).toEqual({ kind: "over", winner: "survivors" });
    expect(finish(3, { b: sick, c: sick })).toEqual({ kind: "over", winner: "survivors" });
  });

  test("the game goes on while anyone healthy is on the board", () => {
    expect(finish(3, { b: { infected: true } })).not.toMatchObject({ kind: "over" });
  });
});

describe("what each player may see", () => {
  const state = setup({
    turn: "z",
    z: { skills: ["mindsEye"] },
    a: { items: ["cure"] },
    b: { items: ["bat", "food"] },
  });

  test("other hands, the deck, the dice and keycard houses stay hidden", () => {
    const view = viewFor(state, "a");
    expect(survivor(view, "a").items).toEqual(["cure"]);
    expect(survivor(view, "b").items).toEqual([]);
    expect(view.handSizes).toEqual({ a: 1, b: 2, c: 0 });
    expect(view).toMatchObject({ deck: [], rng: 0, deckSize: 46 });
    expect(survivor(view, "a").keycardHouse).toBe(0);
  });

  test("Mind's Eye shows one hand, to the Viral only", () => {
    const peeked = act(state, "z", { type: "peek", target: "b" });
    expect(survivor(viewFor(peeked, "z"), "b").items).toEqual(["bat", "food"]);
    expect(survivor(viewFor(peeked, "z"), "a").items).toEqual([]);
    expect(survivor(viewFor(peeked, "a"), "b").items).toEqual([]);
    expect(viewFor(peeked, "a").flags.peeked).toBeNull();
  });

  test("the announcement reveals keycard houses to everyone", () => {
    expect(survivor(viewFor({ ...state, announced: true }, "b"), "a").keycardHouse).toBeGreaterThan(0);
  });
});
