import type { NodeId } from "./board";
import { getNode } from "./board";

export type Direction = "up" | "down" | "left" | "right";

const VECTORS: Record<Direction, readonly [number, number]> = {
  up: [0, -1],
  down: [0, 1],
  left: [-1, 0],
  right: [1, 0],
};

/** The best node of `nodes` in a direction: close, and not too far off to the side. Null when nothing lies that way. */
export function nextNode(from: NodeId, nodes: readonly NodeId[], direction: Direction): NodeId | null {
  const here = getNode(from);
  const [dx, dy] = VECTORS[direction];
  let best: { node: NodeId; cost: number } | null = null;
  for (const node of nodes) {
    if (node === from) continue;
    const there = getNode(node);
    const [x, y] = [there.x - here.x, there.y - here.y];
    const ahead = x * dx + y * dy;
    const aside = Math.abs(x * dy) + Math.abs(y * dx);
    if (ahead <= 0 || aside > ahead * 2.5) continue;
    const cost = ahead + aside * 1.5;
    if (!best || cost < best.cost) best = { node, cost };
  }
  return best?.node ?? null;
}
