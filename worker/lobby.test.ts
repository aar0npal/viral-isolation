import { describe, expect, test } from "bun:test";
import { createGame } from "../src/engine";
import {
  addBot,
  addPerson,
  countWins,
  createLobby,
  listing,
  pick,
  publicLobby,
  removePerson,
  removeSeat,
  seatsToStart,
  setTable,
} from "./lobby";

const room = (...names: string[]) => {
  const lobby = createLobby("ABCD");
  for (const name of names) addPerson(lobby, name, name, `token-${name}`);
  return lobby;
};

describe("lobby", () => {
  test("the first person hosts, and duty passes on when they leave", () => {
    const lobby = room("ann", "ben");
    expect(lobby.host).toBe("ann");
    removePerson(lobby, "ann");
    expect(lobby.host).toBe("ben");
    removePerson(lobby, "ben");
    expect(lobby.host).toBeNull();
  });

  test("holds four survivors and one Viral, then is full", () => {
    const lobby = room("a", "b", "c", "d", "e");
    expect(lobby.seats.map((seat) => seat.role)).toEqual(["survivor", "survivor", "survivor", "survivor", "viral"]);
    expect(() => addPerson(lobby, "f", "f", "t")).toThrow("full");
  });

  test("repeated names get a number and stay within the limit", () => {
    const lobby = room("ann");
    expect(addPerson(lobby, "Ann", "x", "t").name).toBe("Ann 2");
    addPerson(lobby, "abcdefghijklmnop", "y", "t");
    expect(addPerson(lobby, "abcdefghijklmnop", "z", "t").name).toBe("abcdefghijklmn 2");
  });

  test("only the host adds bots and takes seats away, but not their own", () => {
    const lobby = room("ann", "ben");
    expect(() => addBot(lobby, "ben", "bot")).toThrow("host");
    addBot(lobby, "ann", "bot");
    expect(lobby.seats.at(-1)).toMatchObject({ role: "viral", bot: true });
    expect(() => removeSeat(lobby, "ben", "bot")).toThrow("host");
    expect(() => removeSeat(lobby, "ann", "ann")).toThrow("Leave");
    removeSeat(lobby, "ann", "bot");
    removeSeat(lobby, "ann", "ben");
    expect(lobby.seats.map((seat) => seat.id)).toEqual(["ann"]);
  });

  test("a person takes the Viral from a bot but not from a person", () => {
    const lobby = room("ann", "ben");
    addBot(lobby, "ann", "bot");
    pick(lobby, "ann", { type: "pick", role: "viral" });
    expect(lobby.seats.map((seat) => seat.role)).toEqual(["viral", "survivor", "survivor"]);
    expect(() => pick(lobby, "ben", { type: "pick", role: "viral" })).toThrow("Someone else");
  });

  test("characters stay unique", () => {
    const lobby = room("ann", "ben");
    expect(() => pick(lobby, "ann", { type: "pick", look: 2 })).toThrow("already picked");
    pick(lobby, "ann", { type: "pick", look: 5 });
    expect(lobby.seats[0]!.look).toBe(5);
    expect(() => pick(lobby, "ben", { type: "pick", seat: "ann", look: 3 })).toThrow("host");
  });

  test("starts only with a Viral and two survivors", () => {
    const lobby = room("ann");
    expect(() => seatsToStart(lobby, "ann")).toThrow("Viral");
    addBot(lobby, "ann", "b1");
    expect(() => seatsToStart(lobby, "ann")).toThrow("survivors");
    addBot(lobby, "ann", "b2");
    expect(() => createGame(seatsToStart(lobby, "ann"), 1)).not.toThrow();
  });

  test("tokens never appear in what others see", () => {
    expect(
      JSON.stringify(publicLobby(room("ann"), { started: false, watching: 0, isConnected: () => true })),
    ).not.toContain("token");
  });

  test("hats go on and come off, and nobody sees a token", () => {
    const lobby = room("ann");
    pick(lobby, "ann", { type: "pick", hat: "cap" });
    expect(publicLobby(lobby, { started: false, watching: 0, isConnected: () => true }).seats[0]).toEqual({
      id: "ann",
      name: "ann",
      role: "survivor",
      look: 1,
      hat: "cap",
      bot: false,
      wins: 0,
      connected: true,
    });
    pick(lobby, "ann", { type: "pick", hat: null });
    expect(lobby.seats[0]!.hat).toBeUndefined();
  });

  test("keeps score for the table until people leave", () => {
    const lobby = room("ann", "ben");
    addBot(lobby, "ann", "z");
    const state = createGame(seatsToStart(lobby, "ann"), 1);
    state.phase = { kind: "over", winner: "viral" };
    countWins(lobby, state);
    countWins(lobby, state);
    expect(lobby.seats.map((seat) => seat.wins)).toEqual([0, 0, 2]);
  });

  test("strangers see an open table while it has a seat", () => {
    const lobby = room("ann");
    expect(listing(lobby, false)).toBeNull();
    setTable(lobby, "ann", { type: "table", open: true });
    expect(listing(lobby, false)).toEqual({ code: "ABCD", people: 1, seats: 4 });
    expect(listing(lobby, true)).toBeNull();
    for (const bot of ["w", "x", "y", "z"]) addBot(lobby, "ann", bot);
    expect(listing(lobby, false)).toBeNull();
  });

  test("only the host changes the house rules and the village", () => {
    const lobby = room("ann", "ben");
    expect(() => setTable(lobby, "ben", { type: "table", rules: { dark: true } })).toThrow("host");
    setTable(lobby, "ann", { type: "table", rules: { dark: true } });
    setTable(lobby, "ann", { type: "table", level: "ruthless" });
    expect(lobby).toMatchObject({ rules: { dark: true }, level: "ruthless", village: "plain" });
    expect(() => setTable(lobby, "ben", { type: "table", village: "winter" })).toThrow("host");
    setTable(lobby, "ann", { type: "table", village: "winter" });
    expect(lobby.village).toBe("winter");
  });
});
