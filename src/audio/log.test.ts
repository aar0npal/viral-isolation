import { describe, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import type { LogEntry } from "../engine";
import { createGame, EVENT_INFO, viewFor } from "../engine";
import { soundsFor } from "./log";
import { SAMPLES } from "./samples";
import { isSoundName } from "./sfx";

const state = createGame(
  [
    { id: "a", name: "A", role: "survivor", look: 1, bot: false },
    { id: "b", name: "B", role: "survivor", look: 2, bot: true },
    { id: "z", name: "Z", role: "viral", look: 1, bot: true },
  ],
  1,
);
const base = { id: 1, round: 1 };

describe("sounds", () => {
  test("every event names a sound that exists", () => {
    for (const { sfx } of Object.values(EVENT_INFO)) expect(isSoundName(sfx), sfx).toBe(true);
    for (const name of SAMPLES) expect(existsSync(`public/sfx/${name}.mp3`), name).toBe(true);
  });

  test("only your own turn chimes", () => {
    const view = viewFor(state, "a");
    expect(soundsFor({ ...base, type: "turn", player: "a" }, view)).toEqual(["turn"]);
    expect(soundsFor({ ...base, type: "turn", player: "b" }, view)).toEqual([]);
  });

  test("the ending depends on who is listening", () => {
    const over: LogEntry = { ...base, type: "over", winner: "viral" };
    expect(soundsFor(over, viewFor(state, "z"))).toEqual(["win"]);
    expect(soundsFor(over, viewFor(state, "a"))).toEqual(["lose"]);
  });

  test("rain is left to the loop", () => {
    expect(soundsFor({ ...base, type: "event", player: "a", event: "rain" }, viewFor(state, "a"))).toEqual([]);
  });
});
