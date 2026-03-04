import * as z from "zod";
import type { GameView } from "../engine";

const KEY = "viral-isolation:record";
const LIMIT = 200;

const recordSchema = z.array(z.object({ role: z.enum(["survivor", "viral"]), won: z.boolean(), rounds: z.number() }));
export type GameRecord = z.infer<typeof recordSchema>;

export function parseRecord(text: string | null): GameRecord {
  try {
    return recordSchema.parse(JSON.parse(text ?? "[]"));
  } catch {
    return [];
  }
}

export function loadRecord(): GameRecord {
  try {
    return parseRecord(localStorage.getItem(KEY));
  } catch {
    // Private windows may refuse storage.
    return [];
  }
}

/** Whether the person at this screen won. Null when they only watched, or when several people share the screen. */
export function outcome(view: GameView): boolean | null {
  const me = view.viewer === null ? null : view.players[view.viewer];
  if (!me || view.phase.kind !== "over") return null;
  return me.role === "viral" ? view.phase.winner === "viral" : me.escaped;
}

export function remember(view: GameView) {
  const won = outcome(view);
  if (won === null) return;
  const { role } = view.players[view.viewer!]!;
  try {
    localStorage.setItem(KEY, JSON.stringify([...loadRecord(), { role, won, rounds: view.round }].slice(-LIMIT)));
  } catch {
    // The result still shows, it just is not counted.
  }
}

/** Wins in a row, counted back from the latest game. */
export const streak = (record: GameRecord) => record.length - 1 - record.findLastIndex((game) => !game.won);
