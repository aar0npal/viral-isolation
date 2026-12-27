import type { Action, LogEntry, PlayerId } from "../engine";
import type { ClientMessage, LobbyState, ServerMessage, TimeLeft } from "./protocol";
import { CLOSE, PING, PONG } from "./protocol";
import { tokenKey } from "./rooms";
import type { Session } from "./session";
import { SnapshotStore } from "./session";
import type { SavedGame } from "./setup";
import type { ShoutId } from "./shouts";
import { SHOUT_LASTS_MS, SHOUTS } from "./shouts";

export interface LobbySnapshot {
  /** Null until the server answers. */
  lobby: LobbyState | null;
  /** Your seat id. */
  me: PlayerId | null;
  /** Why the room ended for you (missing, full, left). Null while it is open. */
  closed: string | null;
}

const RETRY_MS = { first: 500, max: 60_000 };
const PING_EVERY_MS = 25_000;
const FINAL_CODES: readonly number[] = Object.values(CLOSE);

/** How a session reaches its table, and where it keeps the proof that a seat is its own. */
export interface Road {
  /** Null when there is no way back without help from a person. */
  dial(): WebSocket | null;
  readonly token: { get(): string | null; set(token: string): void; clear(): void };
}

/** Over the internet, to a room on the server. The seat belongs to this tab. */
function roadToServer(code: string): Road {
  const key = tokenKey(code);
  return {
    dial: () => {
      const { protocol, host } = window.location;
      return new WebSocket(`${protocol === "https:" ? "wss" : "ws"}://${host}/api/rooms/${code}/ws`);
    },
    token: {
      get: () => sessionStorage.getItem(key),
      set: (token) => sessionStorage.setItem(key, token),
      clear: () => sessionStorage.removeItem(key),
    },
  };
}

/** Both clocks may disagree about the hour, so the server says how long, not until when. */
const ends = (clock: TimeLeft | null) =>
  clock && { who: clock.who, at: clock.left === 0 ? null : Date.now() + clock.left };

/** A seat in an online room. Before the game starts, use `getLobby` and the lobby methods. */
export class OnlineSession implements Session {
  readonly mode = "online";
  readonly code: string;
  #name: string;
  #road: Road;
  #store = new SnapshotStore();
  #lobby: LobbySnapshot = { lobby: null, me: null, closed: null };
  #lobbyListeners = new Set<() => void>();
  #socket: WebSocket | null = null;
  #retryIn = RETRY_MS.first;
  #retryTimer: ReturnType<typeof setTimeout> | undefined;
  #pingTimer: ReturnType<typeof setInterval> | undefined;
  #heard = true;
  /** Whether the game was still going when this browser came in. */
  sawTheGame = false;
  /** The story so far. The server sends each entry once per connection. */
  #log: LogEntry[] = [];
  /** The finished game, once the server tells it. */
  game: SavedGame | null = null;
  #shouts = 0;
  #done = false;

  constructor(code: string, name: string, road = roadToServer(code.toUpperCase())) {
    this.code = code.toUpperCase();
    this.#road = road;
    this.#name = name;
    this.#store.update({ connected: false });
  }

  open() {
    this.#done = false;
    this.#connect();
  }

  subscribe = this.#store.subscribe;
  getSnapshot = this.#store.getSnapshot;

  subscribeLobby = (listener: () => void) => {
    this.#lobbyListeners.add(listener);
    return () => void this.#lobbyListeners.delete(listener);
  };
  getLobby = () => this.#lobby;

  send(action: Action) {
    this.#post({ type: "action", action });
  }
  pick(change: Omit<Extract<ClientMessage, { type: "pick" }>, "type">) {
    this.#post({ type: "pick", ...change });
  }
  setTable(change: Omit<Extract<ClientMessage, { type: "table" }>, "type">) {
    this.#post({ type: "table", ...change });
  }
  addBot() {
    this.#post({ type: "add-bot" });
  }
  /** Host only: takes a bot or a person off the table. */
  remove(seat: PlayerId) {
    this.#post({ type: "remove", seat });
  }
  start() {
    this.#post({ type: "start" });
  }
  get watching() {
    return this.#lobby.me === null;
  }
  shout(shout: ShoutId) {
    this.#post({ type: "shout", shout });
  }
  /** After a game ends: tells the host you want another. */
  askAgain() {
    this.#post({ type: "again" });
  }
  /** Host only, after a game ends: everyone returns to the lobby. */
  rematch() {
    this.#post({ type: "rematch" });
  }

  /** Gives up the seat for good. */
  leave() {
    if (this.#socket?.readyState === WebSocket.OPEN) this.#post({ type: "leave" });
    this.#road.token.clear();
    this.close();
  }

  /** Disconnects but keeps the seat, so this tab can come back to it. */
  close() {
    this.#done = true;
    clearTimeout(this.#retryTimer);
    clearInterval(this.#pingTimer);
    this.#socket?.close(1000);
    this.#socket = null;
  }

  #post(message: ClientMessage) {
    if (this.#socket?.readyState === WebSocket.OPEN) this.#socket.send(JSON.stringify(message));
    else this.#store.update({ notice: { text: "Reconnecting. Try again in a moment." } });
  }

  #connect() {
    const socket = this.#road.dial();
    if (!socket) return this.#updateLobby({ closed: "The line to the host is gone." });
    this.#socket = socket;

    const greet = () => {
      const token = this.#road.token.get() ?? undefined;
      this.#post({ type: "join", name: this.#name, token });
      this.#heard = true;
      this.#pingTimer = setInterval(() => {
        // No answer to the last ping means the line is dead even if the browser has not noticed.
        if (!this.#heard) return this.#lost(socket);
        this.#heard = false;
        socket.send(PING);
      }, PING_EVERY_MS);
    };
    socket.addEventListener("message", ({ data }) => {
      this.#heard = true;
      if (this.#socket === socket && data !== PONG) this.#receive(JSON.parse(data as string) as ServerMessage);
    });
    socket.addEventListener("close", ({ code, reason }) => {
      if (this.#socket !== socket) return;
      if (!FINAL_CODES.includes(code)) return this.#lost(socket);
      if (code !== CLOSE.replaced) this.#road.token.clear();
      this.close();
      this.#store.update({ connected: false, acting: null });
      this.#updateLobby({ closed: reason || "The room closed." });
    });
    if (socket.readyState === WebSocket.OPEN) greet();
    else socket.addEventListener("open", greet);
  }

  #lost(socket: WebSocket) {
    clearInterval(this.#pingTimer);
    this.#socket = null;
    socket.close();
    this.#store.update({ connected: false, acting: null });
    if (this.#done) return;
    this.#retryTimer = setTimeout(() => this.#connect(), this.#retryIn);
    this.#retryIn = Math.min(this.#retryIn * 2, RETRY_MS.max);
  }

  #receive(message: ServerMessage) {
    switch (message.type) {
      case "welcome":
        if (message.token) this.#road.token.set(message.token);
        else this.#store.update({ notice: { text: "You came too late to play. The next game has a seat for you." } });
        this.#retryIn = RETRY_MS.first;
        this.#log = [];
        this.#store.update({ connected: true });
        return this.#updateLobby({ me: message.seat });
      case "lobby":
        if (!message.lobby.started) {
          this.#log = [];
          this.sawTheGame = false;
          this.#store.update({ view: null, acting: null });
        }
        this.#store.update({ audience: message.lobby.watching, again: message.lobby.again });
        return this.#updateLobby({ lobby: message.lobby });
      case "view":
        this.#log = [...this.#log, ...message.log];
        if (message.view.phase.kind !== "over") this.sawTheGame = true;
        this.game = message.game ?? null;
        return this.#store.update({
          view: { ...message.view, log: this.#log },
          acting: message.acting,
          clock: ends(message.clock),
          away: message.away,
        });
      case "shout":
        return this.#call(message.who, message.shout);
      case "notice":
        return this.#store.update({ notice: { text: message.text } });
    }
  }

  #call(who: PlayerId, words: ShoutId) {
    const shout = { id: ++this.#shouts, who, text: SHOUTS[words] };
    this.#store.update({ shout });
    setTimeout(() => {
      if (this.#store.getSnapshot().shout === shout) this.#store.update({ shout: null });
    }, SHOUT_LASTS_MS);
  }

  #updateLobby(patch: Partial<LobbySnapshot>) {
    this.#lobby = { ...this.#lobby, ...patch };
    for (const listener of this.#lobbyListeners) listener();
  }
}
