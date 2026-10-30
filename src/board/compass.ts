import type { NodeId } from "./board";
import { getNode } from "./board";

/** The angle of each way on screen, in degrees. Right is 0 and up is 90. */
const ANGLES = {
  up: 90,
  left: 180,
  down: 270,
  right: 0,
  upRight: 45,
  upLeft: 135,
  downLeft: 225,
  downRight: 315,
};
export type Way = keyof typeof ANGLES;
export const WAYS = Object.keys(ANGLES) as Way[];

/** Everybody finds the four main keys first, so a corner key has to fit much better to win. */
const CORNER_COST = 45;
const cost = (way: Way, angle: number) => {
  const off = Math.abs(((angle - ANGLES[way] + 540) % 360) - 180);
  // Pressing "left" must never walk to the right.
  return off + (ANGLES[way] % 90 ? CORNER_COST : 0) + (off > 90 ? 360 : 0);
};

/**
 * Gives every node its own way to press, as seen from `from` by a camera turned by `turn` radians.
 * Nodes beyond the eight nearest get none.
 */
export function compass(from: NodeId, nodes: readonly NodeId[], turn: number): Map<NodeId, Way> {
  const here = getNode(from);
  const around = nodes
    .filter((node) => node !== from)
    .map((node) => {
      const { x, y } = getNode(node);
      const [dx, dy] = [x - here.x, y - here.y];
      const right = dx * Math.cos(turn) - dy * Math.sin(turn);
      const up = -dx * Math.sin(turn) - dy * Math.cos(turn);
      return { node, away: Math.hypot(dx, dy), angle: (Math.atan2(up, right) * 180) / Math.PI };
    })
    .toSorted((a, b) => a.away - b.away)
    .slice(0, WAYS.length);

  let best: { cost: number; ways: Way[] } = { cost: Infinity, ways: [] };
  const tryFrom = (i: number, ways: Way[], sum: number) => {
    if (sum >= best.cost) return;
    if (i === around.length) {
      best = { cost: sum, ways };
      return;
    }
    const free = WAYS.filter((way) => !ways.includes(way)).map((way) => ({ way, cost: cost(way, around[i]!.angle) }));
    for (const option of free.toSorted((a, b) => a.cost - b.cost)) {
      tryFrom(i + 1, [...ways, option.way], sum + option.cost);
    }
  };
  tryFrom(0, [], 0);
  return new Map(around.map(({ node }, i) => [node, best.ways[i]!]));
}
