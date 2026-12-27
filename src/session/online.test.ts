import { afterEach, beforeEach, expect, test } from "bun:test";
import { createGame, viewFor } from "../engine";
import { heldRoom } from "./rooms";
import { OnlineSession } from "./online";
import type { LobbyState, ServerMessage } from "./protocol";
import { CLOSE } from "./protocol";

/** A line to a server that only the test controls. */
class FakeSocket extends EventTarget {
  static readonly OPEN = 1;
  static latest: FakeSocket;
  readyState = 1;
  sent: unknown[] = [];
  constructor(readonly url: string) {
    super();
    FakeSocket.latest = this;
  }
  send(raw: string) {
    this.sent.push(JSON.parse(raw));
  }
  close() {
    this.readyState = 3;
  }
  hear(message: ServerMessage) {
    this.dispatchEvent(new MessageEvent("message", { data: JSON.stringify(message) }));
  }
  drop(code: number, reason = "") {
    this.dispatchEvent(Object.assign(new Event("close"), { code, reason }));
  }
}

const real = { WebSocket: globalThis.WebSocket };
const kept = new Map<string, string>();
beforeEach(() => {
  kept.clear();
  Object.assign(globalThis, {
    WebSocket: FakeSocket,
    window: { location: { protocol: "https:", host: "game.test" } },
    sessionStorage: {
      get length() {
        return kept.size;
      },
      key: (i: number) => [...kept.keys()][i] ?? null,
      getItem: (key: string) => kept.get(key) ?? null,
      setItem: (key: string, value: string) => void kept.set(key, value),
      removeItem: (key: string) => void kept.delete(key),
    },
  });
});
afterEach(() => {
  Object.assign(globalThis, real);
  Reflect.deleteProperty(globalThis, "window");
  Reflect.deleteProperty(globalThis, "sessionStorage");
});

const lobby = (started: boolean): LobbyState => ({
  code: "ABCD",
  host: "me",
  seats: [],
  watching: 0,
  started,
  rules: {},
  level: "sharp",
  limit: 120,
  open: false,
  village: "plain",
  again: [],
});

function join() {
  const session = new OnlineSession("abcd", "Ann");
  session.open();
  const socket = FakeSocket.latest;
  socket.dispatchEvent(new Event("open"));
  socket.hear({ type: "welcome", seat: "me", token: "secret" });
  return { session, socket };
}

test("joins by name, and comes back with its token", () => {
  const { session, socket } = join();
  expect(socket.url).toBe("wss://game.test/api/rooms/ABCD/ws");
  expect(socket.sent[0]).toEqual({ type: "join", name: "Ann" });
  expect(session.getSnapshot().connected).toBe(true);
  session.close();
  expect(heldRoom()).toBe("ABCD");
  session.open();
  FakeSocket.latest.dispatchEvent(new Event("open"));
  expect(FakeSocket.latest.sent[0]).toEqual({ type: "join", name: "Ann", token: "secret" });
  session.close();
});

test("puts the story together from the pieces the server sends", () => {
  const { session, socket } = join();
  const seats = ["me", "b", "z"].map((id) => ({
    id,
    name: id,
    role: id === "z" ? ("viral" as const) : ("survivor" as const),
    look: 1,
    bot: false,
  }));
  const { log, ...view } = viewFor(createGame(seats, 1), "me");
  socket.hear({ type: "lobby", lobby: lobby(true) });
  socket.hear({ type: "view", view, log: log.slice(0, 1), acting: null, clock: null, away: [] });
  socket.hear({ type: "view", view, log: log.slice(1), acting: "me", clock: null, away: [] });
  expect(session.getSnapshot()).toMatchObject({ acting: "me", view: { log } });
  // A rematch takes everybody back to the lobby and starts a new story.
  socket.hear({ type: "lobby", lobby: lobby(false) });
  expect(session.getSnapshot().view).toBeNull();
  socket.hear({ type: "view", view, log, acting: null, clock: null, away: [] });
  expect(session.getSnapshot().view!.log).toEqual(log);
  session.close();
});

test("the same shout twice is two shouts", () => {
  const { session, socket } = join();
  session.shout("help");
  expect(socket.sent.at(-1)).toEqual({ type: "shout", shout: "help" });
  socket.hear({ type: "shout", who: "me", shout: "help" });
  const first = session.getSnapshot().shout!;
  socket.hear({ type: "shout", who: "me", shout: "help" });
  expect(first).toMatchObject({ who: "me", text: "Help!" });
  expect(session.getSnapshot().shout!.id).toBeGreaterThan(first.id);
  session.close();
});

test("whoever comes too late watches, and holds no seat to come back to", () => {
  const session = new OnlineSession("abcd", "Late");
  session.open();
  FakeSocket.latest.dispatchEvent(new Event("open"));
  FakeSocket.latest.hear({ type: "welcome", seat: null, token: null });
  expect(session.watching).toBe(true);
  expect(heldRoom()).toBeNull();
  FakeSocket.latest.hear({ type: "lobby", lobby: { ...lobby(true), watching: 1 } });
  expect(session.getSnapshot().audience).toBe(1);
  // The next game has a seat for them.
  FakeSocket.latest.hear({ type: "welcome", seat: "late", token: "secret" });
  expect(session.watching).toBe(false);
  expect(heldRoom()).toBe("ABCD");
  session.close();
});

test("a lost line is not the end, a closed room is", () => {
  const { session, socket } = join();
  socket.drop(1006);
  expect(session.getSnapshot().connected).toBe(false);
  expect(session.getLobby().closed).toBeNull();
  session.close();
  const other = join();
  other.socket.drop(CLOSE.notFound, "That room does not exist.");
  expect(other.session.getLobby().closed).toBe("That room does not exist.");
  expect(heldRoom()).toBeNull();
});
