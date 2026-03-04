import type { NodeId } from "../board/board";
import type { Travel } from "../board/distance";
import { distancesTo } from "../board/distance";
import { viral } from "./queries";
import type { GameState, Viral } from "./types";

/** Which links the Viral may use, given what it has learned. */
export const viralTravel = (player: Viral): Travel => ({
  shortcuts: player.skills.includes("pathfinder"),
  climbs: player.skills.includes("pathfinder"),
  houses: player.skills.includes("apex"),
});

/** Steps the Viral needs to reach `node`, or null when it cannot get there at all. */
export function viralStepsTo(state: GameState, node: NodeId): number | null {
  const hunter = viral(state);
  return distancesTo(node, viralTravel(hunter)).get(hunter.pos) ?? null;
}
