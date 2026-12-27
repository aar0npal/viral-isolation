import type { NodeId } from "../board/board";
import { RuleError } from "../engine";
import { ReplaySession } from "./replay";
import type { SavedGame } from "./setup";

/** How often the people in these games stood on each node of the village. Skips games from older rules. */
export function footfall(games: readonly SavedGame[]): ReadonlyMap<NodeId, number> {
  const visits = new Map<NodeId, number>();
  for (const game of games) {
    if (game.rules?.map === "pier") continue;
    const people = new Set(game.seats.filter((seat) => !seat.bot).map((seat) => seat.id));
    for (const [id, path] of pathsOf(game)) {
      if (people.has(id)) for (const node of path) visits.set(node, (visits.get(node) ?? 0) + 1);
    }
  }
  return visits;
}

function pathsOf(game: SavedGame) {
  try {
    const replay = new ReplaySession(game);
    replay.seek(replay.length);
    return replay.paths;
  } catch (error) {
    if (error instanceof RuleError) return [];
    throw error;
  }
}
