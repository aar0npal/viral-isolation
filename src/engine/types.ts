import type { MapId, NodeId } from "../board/board";
import type { EventId } from "./events";
import type { ItemId, WeaponId } from "./items";
import type { SkillId } from "./skills";

export type PlayerId = string;

interface PlayerBase {
  id: PlayerId;
  name: string;
  /** Which character model to show. */
  look: number;
  /** For show only. The rules never read it. */
  hat?: string | undefined;
  /** Played by the computer. */
  bot: boolean;
  pos: NodeId;
  lastSkip: number;
}

export interface Survivor extends PlayerBase {
  role: "survivor";
  items: ItemId[];
  keycards: number;
  /** House hiding this survivor's keycard. 0 when hidden from the viewer. */
  keycardHouse: number;
  visited: number[];
  infected: boolean;
  escaped: boolean;
  dead: boolean;
  /** Immune through this round (after a cure). */
  immuneRound: number;
  /** Immune until the current turn ends (after using a weapon). */
  shielded: boolean;
  cramped: boolean;
  cures: number;
  /** The last round this survivor sniffed for the Viral. Missing until the first time. */
  lastSniff?: number;
  cleanRounds: number;
}

export interface Viral extends PlayerBase {
  role: "viral";
  points: number;
  skills: SkillId[];
  rats: number;
  infections: number;
  kills: number;
}

export type Player = Survivor | Viral;
export type ObstacleKind = "trap" | "vomit" | "boulder" | "tree";

export interface Obstacle {
  node: NodeId;
  kind: ObstacleKind;
}

/** What the game is waiting for. */
export type Phase =
  | { kind: "ready" }
  | { kind: "moving"; steps: number; trail: NodeId[] }
  /** `targets` are about to be bitten; `waiting` still have a weapon to offer. `steps` is what the mover has left. */
  | { kind: "defend"; targets: PlayerId[]; waiting: PlayerId[]; steps: number; trail: NodeId[] }
  | { kind: "push"; by: PlayerId; distance: number; steps: number; trail: NodeId[] }
  | { kind: "discard" }
  | { kind: "over"; winner: "survivors" | "viral" };

/** Things that reset when a turn starts. */
export interface TurnFlags {
  adrenaline: boolean;
  extraDice: number;
  peeked: PlayerId | null;
  spat: boolean;
  tanked: boolean;
  /** The Viral tried to bite someone this turn, blocked or not. */
  attacked: boolean;
  /** The last step landed on a node with nobody and nothing on it, so a purple node may trigger. */
  cleanLanding: boolean;
}

/** What waits in a house. Only the infected find a cure this way, because it goes straight into them. */
export type Find = "keycard" | "item" | "nothing" | "cure";

export type LogEntry = { id: number; round: number } & (
  | { type: "round" }
  | { type: "turn"; player: PlayerId }
  | { type: "roll"; player: PlayerId; dice: number[]; steps: number }
  | { type: "event"; player: PlayerId; event: EventId }
  | { type: "house"; player: PlayerId; house: number; found: Find }
  | { type: "sniff"; player: PlayerId }
  | { type: "item"; player: PlayerId; item: ItemId; target?: PlayerId }
  | { type: "give"; player: PlayerId; target: PlayerId; what: ItemId | "keycard" }
  | { type: "block"; player: PlayerId; item: WeaponId; tanked: boolean }
  | { type: "infect" | "kill"; player: PlayerId; by: "bite" | "vomit" }
  | { type: "blocked"; player: PlayerId; obstacle: ObstacleKind; tanked: boolean }
  | { type: "skill"; player: PlayerId; skill: SkillId }
  | { type: "escape"; player: PlayerId }
  | { type: "announce"; houses: { player: PlayerId; house: number }[] }
  | { type: "over"; winner: "survivors" | "viral" }
);

/** What a table agrees on before the game: where to play, and changes to the printed rules. */
export interface HouseRules {
  /** The board. The village if nobody says. */
  map?: MapId | undefined;
  /** The Summoner works from inside a house, unlike in the printed rules. On unless somebody turns it off. */
  indoors?: boolean | undefined;
  /** The infected may search houses and sniff out the Viral. Off unless somebody says so, so old games replay as played. */
  scavenger?: boolean | undefined;
  /** Every keycard house is known from the first round. */
  known?: boolean | undefined;
  /** Purple nodes stay quiet. */
  calm?: boolean | undefined;
  /** Healthy survivors only see the Viral when it is close. */
  dark?: boolean | undefined;
  /** Most houses hold a single card. */
  scarce?: boolean | undefined;
  /** The Viral gains twice the points each turn. */
  fierce?: boolean | undefined;
}

export interface GameState {
  rules: HouseRules;
  rng: number;
  round: number;
  /** Index into `order`. */
  turn: number;
  order: PlayerId[];
  players: Record<PlayerId, Player>;
  /** Items left in each house; index 0 is house 1. */
  houses: number[];
  deck: ItemId[];
  discard: ItemId[];
  obstacles: Obstacle[];
  gateOpen: boolean;
  /** Rain lasts until this player finishes their next turn. */
  rain: PlayerId | null;
  phase: Phase;
  /** The Viral's next dice, once somebody has sniffed them out. Thrown already, so they will come true. */
  scent?: number[] | null;
  flags: TurnFlags;
  onslaughtRound: number;
  announced: boolean;
  /** Where survivors last saw the Viral, and whether they still do. Only the dark makes it matter. */
  sighting: { at: NodeId; now: boolean };
  log: LogEntry[];
  nextLogId: number;
}

export type Action =
  | { type: "learn"; skill: SkillId }
  | { type: "peek"; target: PlayerId }
  | { type: "spit"; node: NodeId }
  | { type: "eat-rat" }
  | { type: "use"; item: ItemId; target?: PlayerId }
  | { type: "give"; target: PlayerId; what: ItemId | "keycard" }
  | { type: "cure"; target: PlayerId }
  | { type: "sniff" }
  | { type: "roll" }
  | { type: "skip" }
  | { type: "step"; to: NodeId }
  | { type: "end" }
  | { type: "defend"; player: PlayerId; item: WeaponId | null }
  | { type: "push"; to: NodeId }
  | { type: "discard"; item: ItemId };

export class RuleError extends Error {
  override name = "RuleError";
}
