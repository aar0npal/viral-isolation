import type { NodeId } from "../board/board";
import { getNode, isExit } from "../board/board";
import { canBite, currentPlayer, isSurvivor, isViral, obstacleAt, playersAt, stepsFrom } from "./queries";
import type { GameState } from "./types";

/** For every node in reach: the nodes to walk, ending with that node. */
export type Routes = ReadonlyMap<NodeId, readonly NodeId[]>;

/** The shortest way to every node the current player can reach with the steps they have left. */
export function routes(state: GameState): Routes {
  const found = new Map<NodeId, readonly NodeId[]>();
  if (state.phase.kind !== "moving") return found;
  const { steps, trail } = state.phase;
  const player = currentPlayer(state);
  const queue: { node: NodeId; path: NodeId[] }[] = [{ node: player.pos, path: [] }];

  for (const { node, path } of queue) {
    if (path.length === steps) continue;
    for (const link of stepsFrom(state, player, node, [...trail, ...path])) {
      if (found.has(link.to)) continue;
      const longer = [...path, link.to];
      found.set(link.to, longer);
      if (link.cost !== "drain" && !endsMove(state, link.to)) queue.push({ node: link.to, path: longer });
    }
  }
  return found;
}

/** Whether a move stops on this node, whatever is left of the roll. */
function endsMove(state: GameState, node: NodeId) {
  if (isExit(node) || getNode(node).kind === "house") return true;
  const player = currentPlayer(state);
  const obstacle = obstacleAt(state, node);
  if (obstacle && obstacle.kind !== (isViral(player) ? "vomit" : "trap")) return true;
  const others = playersAt(state, node).filter((other) => other.id !== player.id);
  return isViral(player)
    ? others.filter(isSurvivor).some((other) => canBite(state, other))
    : canBite(state, player) && others.some(isViral);
}
