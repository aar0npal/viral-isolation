import { describe, expect, test } from "bun:test";
import type { Seat } from "../engine";
import { actors, applyAction, chooseAction, createGame } from "../engine";
import { packChallenge, packGame, unpackChallenge, unpackGame } from "./link";
import type { Move } from "./setup";
import type { SavedGame } from "./setup";

const seats: Seat[] = [
  { id: "s1", name: "Mara", role: "survivor", look: 1, bot: true },
  { id: "s2", name: "Zoë", role: "survivor", look: 2, bot: true },
  { id: "viral", name: "Z", role: "viral", look: 1, bot: true },
];

function played(): SavedGame {
  const moves: Move[] = [];
  let state = createGame(seats, 4);
  while (state.phase.kind !== "over") {
    const by = actors(state)[0]!;
    const action = chooseAction(state, by);
    moves.push({ by, action });
    state = applyAction(state, by, action);
  }
  return { seats, seed: 4, level: "sharp", moves };
}

describe("a game in a link", () => {
  test("comes back whole, and fits in an address", async () => {
    const game = played();
    const packed = await packGame(game);
    expect(packed.length).toBeLessThan(3000);
    expect(packed).toMatch(/^[\w-]+$/);
    expect(await unpackGame(packed)).toEqual(game);
  });

  test("a challenge carries the village and a result to beat", async () => {
    const challenge = { seats, seed: 4, level: "sharp", from: "Zoë", won: true, rounds: 7 } as const;
    const packed = await packChallenge(challenge);
    expect(packed.length).toBeLessThan(400);
    expect(await unpackChallenge(packed)).toEqual(challenge);
    expect(await unpackChallenge(await packGame(played()))).toBeNull();
    expect(await unpackChallenge(await packChallenge({ ...challenge, seats: seats.slice(1) }))).toBeNull();
  });

  test("damaged links are refused", async () => {
    const packed = await packGame(played());
    expect(await unpackGame("")).toBeNull();
    expect(await unpackGame("not a game!")).toBeNull();
    expect(await unpackGame(packed.slice(0, 200))).toBeNull();
  });

  test("a link that unpacks into something huge is refused", async () => {
    const bomb = new Blob(["0".repeat(5_000_000)]).stream().pipeThrough(new CompressionStream("deflate-raw"));
    const packed = Buffer.from(await new Response(bomb).arrayBuffer()).toString("base64url");
    expect(await unpackGame(packed)).toBeNull();
  });
});
