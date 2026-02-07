import type { RngHolder } from "./rng";
import { pickWeighted } from "./rng";

export type SurvivorEventId = "nothing" | "panic" | "lucky" | "cramps";
export type ViralEventId = "nothing" | "distraction" | "rat";
export type NodeEventId = "boulder" | "tree" | "rain" | "earthquake";
export type EventId = SurvivorEventId | ViralEventId | NodeEventId;

interface Row<T> {
  id: T;
  chance: number;
}

/** Drawn when a survivor skips. */
export const SURVIVOR_EVENTS: readonly Row<SurvivorEventId>[] = [
  { id: "nothing", chance: 0.4 },
  { id: "panic", chance: 0.2 },
  { id: "lucky", chance: 0.2 },
  { id: "cramps", chance: 0.2 },
];

/** Drawn when the Viral skips. */
export const VIRAL_EVENTS: readonly Row<ViralEventId>[] = [
  { id: "nothing", chance: 0.5 },
  { id: "distraction", chance: 0.3 },
  { id: "rat", chance: 0.2 },
];

/** Drawn when anyone ends a turn on a purple node. */
export const NODE_EVENTS: readonly Row<NodeEventId>[] = [
  { id: "boulder", chance: 0.3 },
  { id: "tree", chance: 0.3 },
  { id: "rain", chance: 0.2 },
  { id: "earthquake", chance: 0.2 },
];

export const EVENT_INFO: Record<EventId, { name: string; text: string; sfx: string }> = {
  nothing: { name: "Nothing happens", text: "The night holds its breath.", sfx: "nothing-happen" },
  panic: { name: "Panic attack", text: "You bolt. Move 5 steps now.", sfx: "panic-attack" },
  lucky: { name: "Lucky day", text: "Draw a card from the discard pile.", sfx: "lucky-day" },
  cramps: { name: "Muscle cramps", text: "Roll one die fewer next turn.", sfx: "leg-cramp" },
  distraction: { name: "Random distraction", text: "A noise. Move 5 steps now.", sfx: "random-distraction" },
  rat: { name: "Rat snack", text: "Keep a rat. Eat it for one extra die.", sfx: "rat-snack" },
  boulder: { name: "Fallen boulder", text: "A boulder blocks the way you came.", sfx: "boulder" },
  tree: { name: "Fallen tree", text: "A tree crashes down in front of you.", sfx: "falling-tree" },
  rain: { name: "Rainy day", text: "Mud everywhere. All movement is halved.", sfx: "rain" },
  earthquake: { name: "Earthquake", text: "Everyone inside a house stumbles out.", sfx: "earthquake" },
};

export const drawEvent = <T extends EventId>(holder: RngHolder, table: readonly Row<T>[]): T =>
  pickWeighted(holder, table).id;
