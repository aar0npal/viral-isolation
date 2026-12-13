import * as z from "zod";
import { readStored, writeStored } from "../ui/storage";
import type { Move } from "./setup";
import type { Setup } from "./setup";
import { savedSchema } from "./setup";

const KEY = "viral-isolation:archive";
const LIMIT = 12;

const archivedSchema = savedSchema.extend({
  /** When it ended, in milliseconds. Also its id. */
  at: z.number(),
  winner: z.enum(["survivors", "viral"]),
  rounds: z.number(),
  /** Kept games never make room for newer ones. */
  kept: z.boolean().default(false),
});
export type ArchivedGame = z.infer<typeof archivedSchema>;

/** Finished games, newest first. */
export const loadArchive = (): ArchivedGame[] => readStored(KEY, z.array(archivedSchema)) ?? [];

export const findArchived = (at: number) => loadArchive().find((game) => game.at === at) ?? null;

/** Files a finished game and returns it. Drops the oldest games when the browser runs out of room. */
export function archive(
  setup: Setup,
  moves: readonly Move[],
  result: Pick<ArchivedGame, "winner" | "rounds">,
): ArchivedGame {
  const game: ArchivedGame = { ...setup, moves: [...moves], ...result, at: Date.now(), kept: false };
  let games = trim([game, ...loadArchive()], LIMIT);
  while (games.length > 0 && !writeStored(KEY, games)) games = trim(games, games.length - 1);
  return game;
}

/** Drops the oldest games over the limit, and kept games only when nothing else is left to drop. */
export function trim<T extends { kept: boolean }>(games: readonly T[], limit: number): T[] {
  const left = [...games];
  while (left.length > limit) {
    const oldest = left.findLastIndex((game) => !game.kept);
    left.splice(oldest === -1 ? left.length - 1 : oldest, 1);
  }
  return left;
}

/** Marks or unmarks a game, and returns the new list. */
export function toggleKept(at: number): ArchivedGame[] {
  const games = loadArchive();
  const game = games.find((other) => other.at === at);
  if (game) game.kept = !game.kept;
  writeStored(KEY, games);
  return games;
}
