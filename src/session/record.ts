import * as z from "zod";
import type { GameView } from "../engine";
import { readStored, writeStored } from "../ui/storage";
import { medalsFor } from "./medals";
import { squaresOf } from "./summary";

const KEY = "viral-isolation:record";
const LIMIT = 200;

const recordSchema = z.array(
  z.object({
    role: z.enum(["survivor", "viral"]),
    won: z.boolean(),
    rounds: z.number(),
    /** The character they played. Older records do not say. */
    look: z.number().optional(),
    medals: z.array(z.string()).default([]),
    /** The day, if this was a daily game. */
    daily: z.string().optional(),
    /** The part of the story it told. */
    chapter: z.string().optional(),
    /** What each round was like. See `squaresOf`. */
    squares: z.string().optional(),
  }),
);
export type GameRecord = z.infer<typeof recordSchema>;

export const loadRecord = (): GameRecord => readStored(KEY, recordSchema) ?? [];

/** Whether the person at this screen won. Null when they only watched, or when several people share the screen. */
export function outcome(view: GameView): boolean | null {
  const me = view.viewer === null ? null : view.players[view.viewer];
  if (!me || view.phase.kind !== "over") return null;
  return me.role === "viral" ? view.phase.winner === "viral" : me.escaped;
}

export function remember(view: GameView, { daily, chapter }: Pick<GameRecord[number], "daily" | "chapter"> = {}) {
  const won = outcome(view);
  if (won === null) return;
  const { role, look } = view.players[view.viewer!]!;
  const game = {
    role,
    look,
    won,
    rounds: view.round,
    medals: medalsFor(view),
    daily,
    chapter,
    squares: squaresOf(view),
  };
  writeStored(KEY, [...loadRecord(), game].slice(-LIMIT));
}

/** Wins in a row, counted back from the latest game. */
export const streak = (record: GameRecord) => record.length - 1 - record.findLastIndex((game) => !game.won);

export interface Tally {
  played: number;
  won: number;
  /** Fewest rounds in a won game. */
  fastest: number | null;
}

/** Sums up one side, or one character on that side. */
export function tally(record: GameRecord, role: GameRecord[number]["role"], look?: number): Tally {
  const games = record.filter((game) => game.role === role && (look === undefined || game.look === look));
  const wins = games.filter((game) => game.won);
  return {
    played: games.length,
    won: wins.length,
    fastest: wins.length > 0 ? Math.min(...wins.map((game) => game.rounds)) : null,
  };
}
