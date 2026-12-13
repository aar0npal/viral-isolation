import { RuleError } from "../engine";
import { ReplaySession } from "./replay";
import type { SavedGame } from "./setup";

/** How often the people in these games rolled each number. Index 0 counts the ones. */
export function diceRolled(games: readonly SavedGame[]): number[] {
  const faces = [0, 0, 0, 0, 0, 0];
  for (const game of games) {
    const people = new Set(game.seats.filter((seat) => !seat.bot).map((seat) => seat.id));
    for (const entry of logOf(game)) {
      if (entry.type === "roll" && people.has(entry.player)) for (const die of entry.dice) faces[die - 1]!++;
    }
  }
  return faces;
}

function logOf(game: SavedGame) {
  try {
    const replay = new ReplaySession(game);
    replay.seek(replay.length);
    return replay.getSnapshot().view!.log;
  } catch (error) {
    if (error instanceof RuleError) return [];
    throw error;
  }
}
