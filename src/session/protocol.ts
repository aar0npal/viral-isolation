import * as z from "zod";
import { MAP_IDS } from "../board/board";
import type { Action, BotLevel, GameView, HouseRules, LogEntry, PlayerId } from "../engine";
import { BOT_LEVELS, ITEM_IDS, SKILL_IDS } from "../engine";
import type { SavedGame } from "./setup";
import type { VillageLook } from "./villages";
import { VILLAGE_LOOKS } from "./villages";
import type { ShoutId } from "./shouts";
import { SHOUT_IDS } from "./shouts";

/** No 0/O or 1/I, so a code survives being read out loud. */
export const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const CODE_LENGTH = 4;
export const ROOM_CODE = new RegExp(`^[${CODE_ALPHABET}]{${CODE_LENGTH}}$`);

export const MAX_MESSAGE_LENGTH = 2048;
export const NAME_LENGTH = 16;
export const LOOKS = { survivor: 8, viral: 5 } as const;

/** Seconds somebody may think about a move before a bot makes it. Zero is for ever. */
export const TIME_LIMITS = [0, 60, 120] as const;
export type TimeLimit = (typeof TIME_LIMITS)[number];

/** WebSocket close codes after which reconnecting is pointless. */
export const CLOSE = { replaced: 4001, refused: 4003, notFound: 4004, left: 4005, removed: 4006 } as const;

/** The usual WebSocket code for a message that is too long. */
export const TOO_LARGE = 1009;

/** Heartbeat frames. The server answers these without waking up. */
export const PING = "ping";
export const PONG = "pong";

const id = z.string().min(1).max(40);
const item = z.enum(ITEM_IDS);

export const actionSchema: z.ZodType<Action> = z.discriminatedUnion("type", [
  z.object({ type: z.literal("learn"), skill: z.enum(SKILL_IDS) }),
  z.object({ type: z.literal("peek"), target: id }),
  z.object({ type: z.literal("spit"), node: id }),
  z.object({ type: z.literal("eat-rat") }),
  z.object({ type: z.literal("use"), item, target: id.optional() }),
  z.object({ type: z.literal("give"), target: id, what: z.union([item, z.literal("keycard")]) }),
  z.object({ type: z.literal("cure"), target: id }),
  z.object({ type: z.literal("sniff") }),
  z.object({ type: z.literal("roll") }),
  z.object({ type: z.literal("skip") }),
  z.object({ type: z.literal("step"), to: id }),
  z.object({ type: z.literal("end") }),
  z.object({ type: z.literal("defend"), player: id, item: z.enum(["pan", "bat"]).nullable() }),
  z.object({ type: z.literal("push"), to: id }),
  z.object({ type: z.literal("discard"), item }),
]);

export const rulesSchema = z.object({
  map: z.enum(MAP_IDS).optional(),
  indoors: z.boolean().optional(),
  scavenger: z.boolean().optional(),
  known: z.boolean().optional(),
  calm: z.boolean().optional(),
  dark: z.boolean().optional(),
  scarce: z.boolean().optional(),
  fierce: z.boolean().optional(),
});

const role = z.enum(["survivor", "viral"]);
const look = z.number().int().min(1).max(LOOKS.survivor);
const name = z.string().trim().min(1).max(NAME_LENGTH);

export const clientMessageSchema = z.discriminatedUnion("type", [
  /** Must be the first message. `token` reclaims a seat after a dropped connection. */
  z.object({ type: z.literal("join"), name, token: z.string().max(64).optional() }),
  /** Changes your own seat. The host may also edit bots by passing `seat`. */
  z.object({
    type: z.literal("pick"),
    seat: id.optional(),
    name: name.optional(),
    role: role.optional(),
    look: look.optional(),
    /** Null takes the hat off. */
    hat: z.string().max(20).nullable().optional(),
  }),
  z.object({ type: z.literal("add-bot") }),
  /** Host only: takes a bot or a person off the table. */
  z.object({ type: z.literal("remove"), seat: id }),
  /** Host only: how this table plays. */
  z.object({
    type: z.literal("table"),
    rules: rulesSchema.optional(),
    level: z.enum(BOT_LEVELS).optional(),
    limit: z.literal(TIME_LIMITS).optional(),
    open: z.boolean().optional(),
    village: z.enum(VILLAGE_LOOKS).optional(),
  }),
  z.object({ type: z.literal("start") }),
  z.object({ type: z.literal("action"), action: actionSchema }),
  z.object({ type: z.literal("shout"), shout: z.enum(SHOUT_IDS) }),
  /** Tells the host that you want another game. */
  z.object({ type: z.literal("again") }),
  z.object({ type: z.literal("rematch") }),
  z.object({ type: z.literal("leave") }),
]);

export type ClientMessage = z.infer<typeof clientMessageSchema>;

export interface LobbySeat {
  id: PlayerId;
  name: string;
  role: "survivor" | "viral";
  look: number;
  hat?: string | undefined;
  bot: boolean;
  /** Games won at this table. */
  wins: number;
  connected: boolean;
}

export interface LobbyState {
  code: string;
  host: PlayerId | null;
  seats: LobbySeat[];
  /** People who came too late to play and look on. */
  watching: number;
  started: boolean;
  rules: HouseRules;
  level: BotLevel;
  limit: TimeLimit;
  /** Strangers may find this room. */
  open: boolean;
  /** What the village wears for everybody here. */
  village: VillageLook;
  /** Who asked for another game after this one. */
  again: PlayerId[];
}

/** A room that anybody may join. */
export interface OpenTable {
  code: string;
  people: number;
  /** Seats a newcomer could take. */
  seats: number;
}

/** How one daily game went for everybody who finished it. */
export interface DailyStats {
  played: number;
  /** How many people won in each number of rounds, fastest first. */
  wins: { rounds: number; games: number }[];
}

/** Somebody the table waits for. */
export interface TimeLeft {
  who: PlayerId;
  /** Milliseconds until a bot moves for them. Zero while one does. */
  left: number;
}

export type ServerMessage =
  /** `seat` is null for somebody who only watches. */
  | { type: "welcome"; seat: PlayerId | null; token: string | null }
  | { type: "lobby"; lobby: LobbyState }
  /** `log` holds only what is new since the last view on this connection. `game` comes with the end, for a replay. */
  | {
      type: "view";
      view: Omit<GameView, "log">;
      log: LogEntry[];
      acting: PlayerId | null;
      clock: TimeLeft | null;
      /** Players whose line dropped. A bot takes over if they stay away. */
      away: PlayerId[];
      game?: SavedGame;
    }
  | { type: "shout"; who: PlayerId; shout: ShoutId }
  | { type: "notice"; text: string };
