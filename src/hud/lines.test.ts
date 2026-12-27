import { expect, test } from "bun:test";
import type { LogEntry, Survivor } from "../engine";
import { createGame } from "../engine";
import { lineFor, witnessFor } from "./lines";

const state = createGame(
  [
    { id: "a", name: "A", role: "survivor", look: 1, bot: true },
    { id: "b", name: "B", role: "survivor", look: 2, bot: true },
    { id: "z", name: "Z", role: "viral", look: 1, bot: true },
  ],
  1,
);
const entry = (rest: object) => ({ id: 6, round: 1, ...rest }) as LogEntry;

test("a cured survivor speaks, not the one with the cure", () => {
  expect(lineFor(entry({ type: "item", item: "cure", player: "a", target: "b" }), state)?.who.id).toBe("b");
});

test("the same moment always gets the same words", () => {
  const found = entry({ type: "house", player: "a", house: 3, found: "keycard" });
  expect(lineFor(found, state)).toEqual(lineFor(found, state));
});

test("the infected growl like the Viral", () => {
  const roll = entry({ type: "roll", player: "a", dice: [1], steps: 1 });
  const before = lineFor(roll, state)!.text;
  const sick = structuredClone(state);
  (sick.players.a as Survivor).infected = true;
  expect(lineFor(roll, sick)!.text).not.toBe(before);
  expect(lineFor(roll, sick)!.text).toBe(
    lineFor(entry({ type: "roll", player: "z", dice: [1], steps: 1 }), state)!.text,
  );
});

test("turns and rounds are silent", () => {
  expect(lineFor(entry({ type: "round" }), state)).toBeNull();
  expect(lineFor(entry({ type: "turn", player: "a" }), state)).toBeNull();
});

test("a healthy friend calls out, never the one it happened to", () => {
  const bite = entry({ type: "infect", player: "a", by: "bite" });
  expect(witnessFor(bite, state)?.who.id).toBe("b");
  expect(witnessFor(bite, state)?.text).toContain("A");
  const sick = structuredClone(state);
  (sick.players.b as Survivor).infected = true;
  expect(witnessFor(bite, sick)).toBeNull();
});

test("a bot worries about an infected friend, and about people first", () => {
  const roll = entry({ type: "roll", player: "a", dice: [1], steps: 1 });
  const sick = structuredClone(state);
  (sick.players.b as Survivor).infected = true;
  expect(lineFor(roll, sick)!.text).not.toBe(lineFor(roll, state)!.text);
  expect(lineFor(roll, sick)!.text).toContain("B");
  sick.players.a!.bot = false;
  expect(lineFor(roll, sick)!.text).toBe(lineFor(roll, state)!.text);
});

test("whoever plays the Summoner calls the other by name", () => {
  const line = lineFor(entry({ type: "item", item: "summoner", player: "a", target: "b" }), state);
  expect(line?.who.id).toBe("a");
  expect(line?.text).toContain("B");
});

test("a bot who gets the keycard promises to open the exit, a person only says thanks", () => {
  const give = entry({ type: "give", player: "b", target: "a", what: "keycard" });
  const promise = lineFor(give, state)!;
  expect(promise.who.id).toBe("a");
  const people = structuredClone(state);
  people.players.a!.bot = false;
  const thanks = lineFor(give, people)!.text;
  expect(thanks).not.toBe(promise.text);
  expect(thanks).toContain("B");
});

test("a bot with the keycard calls the others along until the gate is open", () => {
  const roll = entry({ type: "roll", player: "a", dice: [1], steps: 1 });
  const holding = structuredClone(state);
  (holding.players.a as Survivor).keycards = 1;
  expect(lineFor(roll, holding)!.text).not.toBe(lineFor(roll, state)!.text);
  (holding.players.b as Survivor).escaped = true;
  expect(lineFor(roll, holding)!.text).toBe(lineFor(roll, state)!.text);
});
