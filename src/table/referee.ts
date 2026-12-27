import type { Action, GameState } from "../engine";
import {
  actors,
  applyAction,
  chooseAction,
  createGame,
  getPlayer,
  rideBetween,
  RuleError,
  STANDARD,
  viewFor,
} from "../engine";
import type { ClientMessage, ServerMessage, TimeLeft } from "../session/protocol";
import { CLOSE, clientMessageSchema, MAX_MESSAGE_LENGTH, TOO_LARGE } from "../session/protocol";
import type { SavedGame } from "../session/setup";
import type { ShoutId } from "../session/shouts";
import { SHOUT_REST_MS } from "../session/shouts";
import type { Clock } from "./clock";
import { ring, wind } from "./clock";
import type { Lobby, RoomSeat } from "./lobby";
import {
  addBot,
  addPerson,
  countWins,
  createLobby,
  LobbyError,
  passHost,
  pick,
  publicLobby,
  removePerson,
  removeSeat,
  seatsToStart,
  setTable,
} from "./lobby";

/** Same rhythm as a local game. */
const BOT_DELAY = { step: 330, other: 900 };
/** When an alarm picks up the bots' turn, should the referee restart and lose its timer. */
const RESCUE_MS = 10_000;
const GRACE_MS = 20_000;

export interface RoomData {
  lobby: Lobby;
  state: GameState | null;
  /** Everything needed to watch the current game again. */
  game: SavedGame | null;
  /** When each missing person's seat goes to a bot. */
  grace: Record<string, number>;
  clock: Clock | null;
  touchedAt: number;
}

export const createRoom = (code: string): RoomData => ({
  lobby: createLobby(code),
  state: null,
  game: null,
  grace: {},
  clock: null,
  touchedAt: Date.now(),
});

/** A line to one browser. A server's WebSocket is one, and so is a direct line between two phones. */
export type Line = Pick<WebSocket, "send" | "close"> & {
  /** What the referee remembers about whoever is on the other end. */
  serializeAttachment(tie: unknown): void;
  deserializeAttachment(): unknown;
};

/** Where the referee sits: on the server, or on the phone of whoever hosts. */
export interface Place<L extends Line> {
  lines(): L[];
  /** Keeps the room. `alarmAt` is when the referee wants `alarm` to be called, at the latest. */
  keep(room: RoomData, alarmAt: number): Promise<void> | void;
}

/** Runs one table. Browsers send intentions and get back only what they may see. */
export class Referee<L extends Line> {
  room: RoomData | null;
  readonly #place: Place<L>;
  /** The lobby each line saw last. Lost while a server sleeps, which only costs one extra message. */
  #seen = new WeakMap<L, string>();
  #botTimer: ReturnType<typeof setTimeout> | null = null;
  /** Nobody else moves before this moment, because somebody is still on a ride. */
  #rideEnds = 0;

  constructor(place: Place<L>, room: RoomData | null) {
    this.#place = place;
    this.room = room;
  }

  /** Somebody said something. */
  async hear(socket: L, raw: string) {
    if (!this.room) return socket.close(CLOSE.notFound, "That room has closed.");
    if (raw.length > MAX_MESSAGE_LENGTH) return socket.close(TOO_LARGE, "Message too large.");
    const message = parse(raw);
    if (!message) return send(socket, { type: "notice", text: "The server did not understand that." });

    // Work on a copy, so a refused message cannot leave half a change behind.
    const room = structuredClone(this.room);
    try {
      this.#handle(room, socket, message);
    } catch (error) {
      if (!(error instanceof RuleError || error instanceof LobbyError)) throw error;
      return send(socket, { type: "notice", text: error.message });
    }
    room.touchedAt = Date.now();
    this.room = room;
    await this.#settle(room);
  }

  /** A line went dead. */
  async lose(socket: L) {
    const { room } = this;
    const tie = tieOf(socket);
    if (!room || !tie) return;
    socket.serializeAttachment(null);
    if (tie.seat !== null) {
      if (this.#isConnected(tie.seat)) return;
      room.grace[tie.seat] = Date.now() + GRACE_MS;
    }
    room.touchedAt = Date.now();
    await this.#settle(room);
  }

  /** Looks at the time: missing people lose their seat, and slow ones their move. */
  async alarm() {
    const { room } = this;
    if (!room) return;
    const now = Date.now();
    for (const [id, deadline] of Object.entries(room.grace)) {
      if (deadline > now) continue;
      delete room.grace[id];
      if (room.state) this.#setBot(room.state, id, true);
      else removePerson(room.lobby, id);
      passHost(room.lobby, id, (other) => this.#isConnected(other));
    }
    room.clock = ring(room.clock, now);
    await this.#settle(room);
  }

  /** Whether anybody is still here. */
  get empty() {
    return this.#sockets().length === 0;
  }

  #handle(room: RoomData, socket: L, message: ClientMessage) {
    const tie = tieOf(socket);
    if (message.type === "join") return tie ? undefined : this.#join(room, socket, message);
    if (!tie) throw new LobbyError("Join the room first.");
    const me = tie.seat;
    if (me === null) {
      if (message.type !== "leave") throw new LobbyError("You are only watching this game.");
      return this.#part(socket, CLOSE.left, "You left the room.");
    }

    const { lobby } = room;
    if (message.type === "leave") return this.#leave(room, socket, me);
    if (message.type === "action") return this.#act(room, me, message.action);
    if (message.type === "shout") return this.#shout(socket, message.shout);
    if (message.type === "again") {
      if (room.state?.phase.kind === "over" && !lobby.again.includes(me)) lobby.again.push(me);
      return;
    }
    if (message.type === "rematch") {
      if (lobby.host !== me) throw new LobbyError("Only the host can do that.");
      if (room.state?.phase.kind !== "over") throw new LobbyError("Finish this game first.");
      room.state = null;
      room.game = null;
      lobby.again = [];
      for (const seat of lobby.seats.filter((other) => !other.bot && !this.#isConnected(other.id))) {
        delete room.grace[seat.id];
        removePerson(lobby, seat.id);
      }
      return this.#seatWatchers(lobby);
    }

    if (room.state) throw new LobbyError("The game has already started.");
    if (message.type === "pick") return pick(lobby, me, message);
    if (message.type === "table") return setTable(lobby, me, message);
    if (message.type === "add-bot") return addBot(lobby, me, shortId());
    if (message.type === "remove") return this.#remove(room, me, message.seat);

    const seats = seatsToStart(lobby, me);
    const seed = crypto.getRandomValues(new Int32Array(1))[0]!;
    const rules = { ...STANDARD, ...lobby.rules };
    room.state = createGame(seats, seed, rules);
    room.game = { seats, seed, rules, level: lobby.level, moves: [] };
  }

  #join(room: RoomData, socket: L, { name, token }: Extract<ClientMessage, { type: "join" }>) {
    const { lobby } = room;
    let seat = token ? lobby.seats.find((other) => other.token === token) : undefined;
    if (seat) {
      for (const other of this.#sockets(seat.id)) {
        this.#part(other, CLOSE.replaced, "You opened this room somewhere else.");
      }
    } else if (room.state) {
      socket.serializeAttachment({ seat: null, name, heard: 0 } satisfies Tie);
      return send(socket, { type: "welcome", seat: null, token: null });
    } else {
      return this.#sit(lobby, socket, name);
    }
    delete room.grace[seat.id];
    lobby.host ??= seat.id;
    if (room.state) this.#setBot(room.state, seat.id, false);
    this.#welcome(socket, seat);
  }

  /** Gives somebody new a seat, or shows them the door when the table is full. */
  #sit(lobby: Lobby, socket: L, name: string) {
    try {
      this.#welcome(socket, addPerson(lobby, name, shortId(), crypto.randomUUID()));
    } catch (error) {
      if (!(error instanceof LobbyError)) throw error;
      this.#part(socket, CLOSE.refused, error.message);
    }
  }

  #welcome(socket: L, { id, name, token }: RoomSeat) {
    socket.serializeAttachment({ seat: id, name, heard: 0 } satisfies Tie);
    send(socket, { type: "welcome", seat: id, token });
  }

  /** Lets go of a socket for good. */
  #part(socket: L, code: number, reason: string) {
    socket.serializeAttachment(null);
    socket.close(code, reason);
  }

  /** The next game has room for the people who had to watch this one. */
  #seatWatchers(lobby: Lobby) {
    for (const socket of this.#watchers()) this.#sit(lobby, socket, tieOf(socket)!.name);
  }

  #leave(room: RoomData, socket: L, me: string) {
    this.#part(socket, CLOSE.left, "You left the room.");
    delete room.grace[me];
    if (!room.state) return removePerson(room.lobby, me);
    // Mid-game the seat stays on the board and a bot takes it for good.
    const seat = room.lobby.seats.find((other) => other.id === me);
    if (seat) Object.assign(seat, { bot: true, token: null });
    this.#setBot(room.state, me, true);
    passHost(room.lobby, me, (id) => this.#isConnected(id));
  }

  #shout(socket: L, shout: ShoutId) {
    const tie = tieOf(socket)!;
    const now = Date.now();
    if (tie.seat === null || now - (tie.shoutAt ?? 0) < SHOUT_REST_MS) return;
    socket.serializeAttachment({ ...tie, shoutAt: now } satisfies Tie);
    for (const other of this.#sockets()) send(other, { type: "shout", who: tie.seat, shout });
  }

  #remove(room: RoomData, me: string, seat: string) {
    removeSeat(room.lobby, me, seat);
    delete room.grace[seat];
    for (const socket of this.#sockets(seat)) this.#part(socket, CLOSE.removed, "The host took you off the table.");
  }

  #act(room: RoomData, me: string, action: Action) {
    this.#move(room, me, action);
    // Every move earns fresh time.
    if (room.clock?.who === me) room.clock = null;
  }

  /** Runs the clock only while other people wait. */
  #wind(room: RoomData) {
    const { state, lobby } = room;
    const person = state && actors(state).find((id) => !getPlayer(state, id).bot);
    const waiting = lobby.seats.some((seat) => !seat.bot && seat.id !== person && this.#isConnected(seat.id));
    room.clock = wind(room.clock, (waiting && person) || undefined, lobby.limit, Date.now());
  }

  #setBot(state: GameState, id: string, bot: boolean) {
    getPlayer(state, id).bot = bot;
  }

  /** Lines of players and watchers, optionally for one seat. */
  #sockets(seat?: string): L[] {
    return this.#place.lines().filter((socket) => {
      const tie = tieOf(socket);
      return tie !== null && (seat === undefined || tie.seat === seat);
    });
  }

  #watchers() {
    return this.#sockets().filter((socket) => tieOf(socket)!.seat === null);
  }

  #isConnected(seat: string) {
    return this.#sockets(seat).length > 0;
  }

  #broadcast(room: RoomData) {
    const lobby = JSON.stringify({
      type: "lobby",
      lobby: publicLobby(room.lobby, {
        started: room.state !== null,
        watching: this.#watchers().length,
        isConnected: (id) => this.#isConnected(id),
      }),
    } satisfies ServerMessage);
    for (const socket of this.#sockets()) {
      const tie = tieOf(socket)!;
      const { seat, heard } = tie;
      if (this.#seen.get(socket) !== lobby) send(socket, lobby);
      this.#seen.set(socket, lobby);
      const { state, game } = room;
      if (!state) {
        if (heard > 0) socket.serializeAttachment({ ...tie, heard: 0 } satisfies Tie);
        continue;
      }
      const { log, ...view } = viewFor(state, seat);
      const fresh = log.filter((entry) => entry.id > heard);
      send(socket, {
        type: "view",
        view,
        log: fresh,
        acting: seat && actors(state).includes(seat) ? seat : null,
        clock: timeLeft(room.clock),
        away: Object.keys(room.grace),
        ...(state.phase.kind === "over" && game && { game }),
      });
      if (fresh.length > 0) socket.serializeAttachment({ ...tie, heard: fresh.at(-1)!.id } satisfies Tie);
    }
  }

  /** Tells everybody what changed, sets the next bot going and keeps the result. */
  async #settle(room: RoomData) {
    this.#show(room);
    const due = [...Object.values(room.grace), room.clock?.at ?? Infinity];
    if (this.#botToMove(room)) due.push(Date.now() + RESCUE_MS);
    try {
      await this.#place.keep(room, Math.min(...due));
    } catch (error) {
      // Storage has a daily limit. The game can go on from memory without it.
      console.error("Could not save the room.", error);
    }
  }

  #show(room: RoomData) {
    this.#wind(room);
    this.#broadcast(room);
    const bot = this.#botToMove(room);
    if (!bot || !room.state) {
      if (this.#botTimer !== null) clearTimeout(this.#botTimer);
      this.#botTimer = null;
      return;
    }
    const ride = Math.max(0, this.#rideEnds - Date.now());
    const pause = ride + (chooseAction(room.state, bot).type === "step" ? BOT_DELAY.step : BOT_DELAY.other);
    this.#botTimer ??= setTimeout(() => void this.#moveBot(), pause);
  }

  /**
   * Moves one bot. Bots always choose the same move in the same position, so a room that restarts
   * plays their turn again from the last save. That is why only the end of their turn is stored.
   */
  async #moveBot() {
    this.#botTimer = null;
    const room = this.room;
    const bot = room && this.#botToMove(room);
    if (!bot || !room.state) return;
    this.#move(room, bot, chooseAction(room.state, bot, room.lobby.level));
    if (nextBot(room)) this.#show(room);
    else await this.#settle(room);
  }

  /** Makes a move and writes it down. */
  #move(room: RoomData, by: string, action: Action) {
    if (!room.state || !room.game) throw new LobbyError("The game has not started.");
    const before = room.state;
    room.state = applyAction(before, by, action);
    room.game.moves.push({ by, action });
    this.#rideEnds = Date.now() + rideBetween(before, room.state) * 1000;
    if (room.state.phase.kind === "over") countWins(room.lobby, room.state);
  }

  /** Bots wait while nobody is watching. */
  #botToMove(room: RoomData) {
    return this.#sockets().length > 0 ? nextBot(room) : undefined;
  }
}

/** The next bot to move, or the person a bot moves for because they ran out of time. */
const nextBot = ({ state, clock }: RoomData) =>
  state ? actors(state).find((id) => getPlayer(state, id).bot || (clock?.who === id && clock.at === null)) : undefined;

const timeLeft = (clock: Clock | null): TimeLeft | null =>
  clock && { who: clock.who, left: clock.at === null ? 0 : Math.max(1, clock.at - Date.now()) };

const shortId = () => crypto.randomUUID().slice(0, 8);

/** What a line remembers, even while a server sleeps. */
interface Tie {
  /** Null for somebody who only watches. */
  seat: string | null;
  name: string;
  /** The last log entry this socket was sent. */
  heard: number;
  /** When it last called something out. */
  shoutAt?: number;
}

const tieOf = (socket: Line) => socket.deserializeAttachment() as Tie | null;

function send(socket: Line, message: ServerMessage | string) {
  try {
    socket.send(typeof message === "string" ? message : JSON.stringify(message));
  } catch {
    // The socket is closing; its close handler does the clean-up.
  }
}

function parse(raw: string): ClientMessage | null {
  try {
    return clientMessageSchema.safeParse(JSON.parse(raw)).data ?? null;
  } catch {
    return null;
  }
}
