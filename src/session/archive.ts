import * as z from "zod";
import { readStored, writeStored } from "../ui/storage";
import type { Move } from "./local";
import type { Setup } from "./save";
import { savedSchema } from "./save";

const KEY = "viral-isolation:archive";
const LIMIT = 12;

const archivedSchema = savedSchema.extend({
  /** When it ended, in milliseconds. Also its id. */
  at: z.number(),
  winner: z.enum(["survivors", "viral"]),
  rounds: z.number(),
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
  const game: ArchivedGame = { ...setup, moves: [...moves], ...result, at: Date.now() };
  let games = [game, ...loadArchive()].slice(0, LIMIT);
  while (games.length > 0 && !writeStored(KEY, games)) games = games.slice(0, -1);
  return game;
}
