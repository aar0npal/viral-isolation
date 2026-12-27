import { describe, expect, test } from "bun:test";
import type { GameState, ItemId, Survivor, Viral } from "./index";
import { applyAction, BOT_LEVELS, chooseAction, createGame, legalSteps } from "./index";

interface Setup {
  /** The bot whose turn it is. */
  helper?: Partial<Survivor>;
  /** A person, infected. */
  you?: Partial<Survivor>;
  /** Another bot, healthy unless told otherwise. */
  other?: Partial<Survivor>;
  steps?: number;
}

/** The bot stands on w9, right before the exit at the end of the wall. The Viral is far away. */
function setup({ helper, you, other, steps }: Setup): GameState {
  const state = createGame(
    [
      { id: "helper", name: "Helper", role: "survivor", look: 1, bot: true },
      { id: "you", name: "You", role: "survivor", look: 2, bot: false },
      { id: "other", name: "Other", role: "survivor", look: 3, bot: true },
      { id: "z", name: "Viral", role: "viral", look: 1, bot: true },
    ],
    1,
  );
  state.order = ["helper", "you", "other", "z"];
  Object.assign(state.players.helper as Survivor, { pos: "w9", items: [], keycards: 1 }, helper);
  Object.assign(state.players.you as Survivor, { pos: "w6", items: [], infected: true }, you);
  Object.assign(state.players.other as Survivor, { pos: "t9", items: [] }, other);
  (state.players.z as Viral).pos = "o4";
  if (steps) state.phase = { kind: "moving", steps, trail: [(state.players.helper as Survivor).pos] };
  return state;
}

/** Lets the bot finish its turn. */
function finish(state: GameState, level: (typeof BOT_LEVELS)[number]): GameState {
  let next = state;
  while (next.order[next.turn] === "helper" && next.phase.kind !== "ready") {
    next = applyAction(next, "helper", chooseAction(next, "helper", level));
  }
  return next;
}

const items = (item: ItemId) => ({ items: [item] });
const you = (state: GameState) => state.players.you as Survivor;

describe.each(BOT_LEVELS)("a %s bot and an infected person", (level) => {
  test("brings the cure, though the way out is one step away", () => {
    // The dice seed decides when a relaxed bot wanders off.
    for (let rng = 1; rng <= 20; rng++) {
      const state = { ...setup({ helper: { items: ["cure"] }, steps: 6 }), rng };
      const next = finish(state, level);
      expect((next.players.helper as Survivor).escaped).toBe(false);
      expect(you(next).infected).toBe(false);
    }
  });

  test("calls them over with a Summoner, then cures them", () => {
    const state = setup({ helper: { items: ["summoner", "cure"] } });
    const call = chooseAction(state, "helper", level);
    expect(call).toEqual({ type: "use", item: "summoner", target: "you" });
    const met = applyAction(state, "helper", call);
    const cure = chooseAction(met, "helper", level);
    expect(cure).toEqual({ type: "cure", target: "you" });
    expect(you(applyAction(met, "helper", cure)).infected).toBe(false);
  });

  test("looks for a cure instead of leaving", () => {
    // Nobody else can: the other one is infected too.
    const state = setup({ other: { infected: true }, steps: 6 });
    expect(chooseAction(state, "helper", level)).not.toEqual({ type: "step", to: "exit" });
  });

  test("leaves once there is nobody to help, or nowhere left to look", () => {
    const out = { type: "step", to: "exit" } as const;
    const healthy = setup({ you: { infected: false }, steps: 1 });
    expect(legalSteps(healthy).map((link) => link.to)).toContain("exit");
    if (level !== "relaxed") expect(chooseAction(healthy, "helper", level)).toEqual(out);
    const visited = healthy.houses.map((_, i) => i + 1);
    const searched = setup({ helper: { visited }, steps: 1 });
    if (level !== "relaxed") expect(chooseAction(searched, "helper", level)).toEqual(out);
  });

  test("helps a person before another bot", () => {
    const state = setup({ helper: { items: ["cure"] }, you: { pos: "w9" }, other: { pos: "w9", infected: true } });
    expect(chooseAction(state, "helper", level)).toEqual({ type: "cure", target: "you" });
  });
});

describe.each(BOT_LEVELS)("a %s bot and the only keycard", (level) => {
  const healthy = { infected: false };

  test("opens the gate while a healthy friend can look for the cure", () => {
    for (let rng = 1; rng <= 20; rng++) {
      const next = finish({ ...setup({ steps: 6 }), rng }, level);
      expect((next.players.helper as Survivor).escaped).toBe(true);
      expect(next.gateOpen).toBe(true);
    }
  });

  test("summons whoever holds it when standing near the exit", () => {
    const state = setup({
      helper: { ...items("summoner"), keycards: 0 },
      you: healthy,
      other: { keycards: 1 },
    });
    expect(chooseAction(state, "helper", level)).toEqual({ type: "use", item: "summoner", target: "other" });
  });

  test("calls a far friend to the gate before opening it", () => {
    const state = setup({ helper: items("summoner"), you: healthy });
    expect(chooseAction(state, "helper", level)).toEqual({ type: "use", item: "summoner", target: "other" });
  });

  test("trades places with a friend who is near the exit", () => {
    const state = setup({ helper: { ...items("swapper"), pos: "t9" }, you: { ...healthy, pos: "w9" } });
    expect(chooseAction(state, "helper", level)).toEqual({ type: "use", item: "swapper", target: "you" });
  });

  test("trades its place near the exit to whoever holds it", () => {
    const state = setup({
      helper: { ...items("swapper"), keycards: 0 },
      you: healthy,
      other: { keycards: 1 },
    });
    expect(chooseAction(state, "helper", level)).toEqual({ type: "use", item: "swapper", target: "other" });
  });

  test("keeps the Swapper off its friends once the gate is open", () => {
    const state = setup({ helper: { ...items("swapper"), pos: "t9" }, you: { ...healthy, pos: "w9" } });
    state.gateOpen = true;
    expect(chooseAction(state, "helper", level)).not.toMatchObject({ item: "swapper", target: "you" });
  });

  test("hands it over once infected", () => {
    const state = setup({ helper: { infected: true }, you: { ...healthy, pos: "w9" }, steps: 6 });
    expect(chooseAction(state, "helper", level)).toEqual({ type: "give", target: "you", what: "keycard" });
  });
});
