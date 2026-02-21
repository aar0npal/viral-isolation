import { expect, test } from "bun:test";
import type { Seat } from "../engine";
import { actors, applyAction, chooseAction, createGame } from "../engine";
import { clientMessageSchema } from "./protocol";

test("every action a real game produces survives validation unchanged", () => {
  const seats = ["a", "b", "c", "d", "z"].map(
    (id, i): Seat => ({
      id,
      name: id,
      role: id === "z" ? "viral" : "survivor",
      look: (i % 2) + 1,
      bot: true,
    }),
  );
  const seen = new Set<string>();
  for (let seed = 1; seed <= 10; seed++) {
    let state = createGame(seats, seed);
    while (state.phase.kind !== "over") {
      const actor = actors(state)[0]!;
      const action = chooseAction(state, actor);
      seen.add(action.type);
      const message = { type: "action" as const, action };
      expect(clientMessageSchema.parse(JSON.parse(JSON.stringify(message)))).toEqual(message);
      state = applyAction(state, actor, action);
    }
  }
  expect(seen.size).toBeGreaterThan(7);
});

test("rejects malformed messages", () => {
  for (const bad of [
    null,
    {},
    { type: "join", name: "  " },
    { type: "join", name: "x".repeat(17) },
    { type: "action", action: { type: "fly" } },
    { type: "action", action: { type: "use", item: "keycard" } },
    { type: "action", action: { type: "step", to: "x".repeat(500) } },
    { type: "pick", look: 99 },
  ]) {
    expect(clientMessageSchema.safeParse(bad).success).toBe(false);
  }
});
