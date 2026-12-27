import { afterEach, beforeEach, expect, test } from "bun:test";
import type { Road } from "../session/online";
import { OnlineSession } from "../session/online";
import { createRoom } from "../table/referee";
import { loop } from "./line";
import { NearTable } from "./table";

const kept = new Map<string, string>();
beforeEach(() => {
  kept.clear();
  Object.assign(globalThis, {
    sessionStorage: {
      getItem: (key: string) => kept.get(key) ?? null,
      setItem: (key: string, value: string) => void kept.set(key, value),
      removeItem: (key: string) => void kept.delete(key),
    },
  });
});
afterEach(() => void Reflect.deleteProperty(globalThis, "sessionStorage"));

const settle = () => Bun.sleep(5);

function sitDown(table: NearTable, name: string) {
  let token: string | null = null;
  const lines: ReturnType<typeof loop>[0][] = [];
  const road: Road = {
    dial: () => {
      const [mine, theirs] = loop();
      table.admit(theirs);
      lines.push(mine);
      return mine as unknown as WebSocket;
    },
    token: { get: () => token, set: (next) => void (token = next), clear: () => void (token = null) },
  };
  const session = new OnlineSession(table.code, name, road);
  session.open();
  return { session, lines };
}

test("a phone runs a whole table without a server", async () => {
  const table = new NearTable(createRoom("AB2C"));
  const { session: ann } = sitDown(table, "Ann");
  await settle();
  const { session: ben } = sitDown(table, "Ben");
  await settle();
  expect(ann.getLobby().lobby?.seats.map((seat) => seat.name)).toEqual(["Ann", "Ben"]);
  expect(ann.getLobby().lobby?.host).toBe(ann.getLobby().me);

  ann.addBot();
  await settle();
  ann.start();
  await settle();
  const [mine, theirs] = [ann.getSnapshot().view!, ben.getSnapshot().view!];
  expect(mine.viewer).toBe(ann.getLobby().me);
  expect(theirs.viewer).toBe(ben.getLobby().me);
  expect(theirs.order).toEqual(mine.order);
  // Nobody gets the dice seed or the deck.
  expect(theirs).toMatchObject({ rng: 0, deck: [] });

  table.close();
  await settle();
  expect(ben.getLobby().closed).toBe("The host closed the table.");
});

test("a lost line keeps the seat, and a new one gets it back", async () => {
  const table = new NearTable(createRoom("AB2C"));
  const { session: ann } = sitDown(table, "Ann");
  await settle();
  const { session: ben, lines } = sitDown(table, "Ben");
  await settle();
  const seat = ben.getLobby().me;
  ben.close();
  expect(lines[0]!.readyState).toBe(WebSocket.CLOSED);
  await settle();
  expect(ann.getLobby().lobby?.seats[1]).toMatchObject({ name: "Ben", connected: false });
  ben.open();
  await settle();
  expect(ben.getLobby().me).toBe(seat);
  expect(ann.getLobby().lobby?.seats[1]).toMatchObject({ connected: true });
  table.close();
});

test("a reload of the host's page brings the table back", async () => {
  const table = new NearTable(createRoom("AB2C"));
  sitDown(table, "Ann");
  await settle();
  const again = new NearTable();
  expect(again.code).toBe("AB2C");
  table.close();
  expect(new NearTable().code).not.toBe("");
  again.close();
});

test("long messages arrive in one piece", async () => {
  const [a, b] = loop();
  const text = "é".repeat(50_000);
  const heard = new Promise((done) => b.addEventListener("message", (event) => done((event as MessageEvent).data)));
  a.send(text);
  expect(await heard).toBe(text);
});
