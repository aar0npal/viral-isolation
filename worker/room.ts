import { DurableObject } from "cloudflare:workers";
import { CLOSE, PING, PONG, TOO_LARGE } from "../src/session/protocol";
import { listing } from "../src/table/lobby";
import type { RoomData } from "../src/table/referee";
import { createRoom, Referee } from "../src/table/referee";
import type { Env } from "./index";
import { ALL_TABLES } from "./tables";

const IDLE_MS = 24 * 60 * 60 * 1000;
const MAX_SOCKETS = 16;

/** One room on the server. It gives the referee lines, a memory and an alarm. */
export class Room extends DurableObject<Env> {
  #referee: Referee<WebSocket>;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    const place = {
      lines: () => ctx.getWebSockets(),
      keep: (room: RoomData, alarmAt: number) => this.#store(room, alarmAt),
    };
    this.#referee = new Referee(place, ctx.storage.kv.get<RoomData>("room") ?? null);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair(PING, PONG));
  }

  /** Claims this code. False if a room already lives here. */
  async create(code: string): Promise<boolean> {
    if (this.#referee.room) return false;
    const room = createRoom(code);
    await this.#store(room, Infinity);
    this.#referee.room = room;
    return true;
  }

  override async fetch(): Promise<Response> {
    const { 0: client, 1: server } = new WebSocketPair();
    const { room } = this.#referee;
    if (!room || this.ctx.getWebSockets().length >= MAX_SOCKETS) {
      // Accept first: browsers cannot read the status of a refused upgrade.
      server.accept();
      if (room) server.close(CLOSE.refused, "This room is full.");
      else server.close(CLOSE.notFound, "That room does not exist.");
    } else {
      this.ctx.acceptWebSocket(server);
    }
    return new Response(null, { status: 101, webSocket: client });
  }

  override async webSocketMessage(socket: WebSocket, raw: string | ArrayBuffer) {
    if (typeof raw !== "string") return socket.close(TOO_LARGE, "Message too large.");
    await this.#referee.hear(socket, raw);
  }

  override async webSocketClose(socket: WebSocket, code: number) {
    const valid = code >= 1000 && code < 5000 && ![1004, 1005, 1006, 1015].includes(code);
    socket.close(valid ? code : 1000);
    await this.#referee.lose(socket);
  }

  override async webSocketError(socket: WebSocket) {
    await this.#referee.lose(socket);
  }

  override async alarm() {
    const { room, empty } = this.#referee;
    if (!room) return;
    if (empty && Date.now() - room.touchedAt >= IDLE_MS) {
      this.#referee.room = null;
      await this.ctx.storage.deleteAll();
      return;
    }
    await this.#referee.alarm();
  }

  /** Writes the room down. An alarm that rings too early only looks around and sets the next one. */
  async #store(room: RoomData, alarmAt: number) {
    const { storage } = this.ctx;
    storage.kv.put("room", room);
    const next = Math.min(alarmAt, room.touchedAt + IDLE_MS);
    const alarm = await storage.getAlarm();
    // Every new alarm counts as a write, and the free plan has a daily limit for the whole account.
    if (alarm === null || next < alarm) await storage.setAlarm(next);
    await this.#announce(room);
  }

  /** Tells the list of open tables when this room starts or stops looking for people. */
  async #announce({ lobby, state }: RoomData) {
    const table = listing(lobby, state !== null);
    const said = JSON.stringify(table);
    if (said === (this.ctx.storage.kv.get<string>("listing") ?? "null")) return;
    const tables = this.env.TABLES.getByName(ALL_TABLES);
    await (table ? tables.show(table) : tables.hide(lobby.code));
    this.ctx.storage.kv.put("listing", said);
  }
}
