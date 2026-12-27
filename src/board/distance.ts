import type { NodeId } from "./board";
import { getNode, isExit, isShortcut, linksFrom } from "./board";

/** How a piece may travel when planning ahead. */
export interface Travel {
  shortcuts: boolean;
  climbs: boolean;
  houses: boolean;
}

const DRAIN_COST = 3;
const cache = new Map<string, ReadonlyMap<NodeId, number>>();

/** Steps from every node to `goal`. Shortcuts that eat the whole roll are priced as 3 steps. */
export function distancesTo(goal: NodeId, travel: Travel): ReadonlyMap<NodeId, number> {
  const key = `${goal}|${travel.shortcuts}|${travel.climbs}|${travel.houses}`;
  const known = cache.get(key);
  if (known) return known;

  const distances = new Map<NodeId, number>([[goal, 0]]);
  const queue = [goal];
  while (queue.length > 0) {
    queue.sort((a, b) => distances.get(a)! - distances.get(b)!);
    const node = queue.shift()!;
    // You may start or finish at a house or the exit, but never pass through one.
    const solid = getNode(node).kind === "house" || isExit(node);
    if (node !== goal && solid) continue;
    for (const { to } of linksFrom(node)) {
      const forward = linksFrom(to).find((link) => link.to === node)!;
      if (isShortcut(forward.kind) && !travel.shortcuts) continue;
      if (forward.reverse && !travel.climbs) continue;
      if (getNode(node).kind === "house" && !travel.houses) continue;
      const total = distances.get(node)! + (forward.cost === "drain" ? DRAIN_COST : 1);
      if (total >= (distances.get(to) ?? Infinity)) continue;
      distances.set(to, total);
      queue.push(to);
    }
  }
  cache.set(key, distances);
  return distances;
}
