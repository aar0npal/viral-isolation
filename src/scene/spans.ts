import { MathUtils, Vector3 } from "three";
import type { NodeId } from "../board/board";
import { getNode, SHORTCUTS, toWorld } from "../board/board";
import { onGround } from "./terrain";

/** Ropes and ladders: where they are fixed, for the models and for whoever travels on them. */

export const POST_SIZE = 1.6;
/** Where the crossbar of a post holds the rope. It clears the tallest hat. */
const TIE = 1.4 * POST_SIZE;
/** Posts stand this far behind their node, in board pixels. */
const BEHIND = 40;
const SAG = 0.45;

export interface Rope {
  /** The foot of each post. */
  posts: readonly [Vector3, Vector3];
  /** Puts `out` on the rope, `t` of the way from node to node. Goes on to the posts below 0 and above 1. */
  at: (out: Vector3, t: number) => Vector3;
  /** How far `t` runs past each node to reach its post. */
  over: number;
}

type Ground = (x: number, y: number) => [number, number, number];

export function hang(from: NodeId, to: NodeId, ground: Ground): Rope {
  const [a, b] = [getNode(from), getNode(to)];
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  const over = BEHIND / length;
  const post = (t: number) => new Vector3(...ground(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t));
  const posts = [post(-over), post(1 + over)] as const;
  return {
    posts,
    over,
    at: (out, t) => {
      const along = (t + over) / (1 + 2 * over);
      out.lerpVectors(posts[0], posts[1], along);
      out.y += TIE - Math.sin(along * Math.PI) * SAG;
      return out;
    },
  };
}

export interface Ladder {
  foot: Vector3;
  head: Vector3;
}

/** Each leans against its cliff or wall without cutting into it. In board pixels. */
const LADDERS: Record<string, readonly [foot: Spot, head: Spot]> = {
  "b2-c1": [
    { x: 540, y: 196, z: 0 },
    { x: 608, y: 196, z: 2.5 },
  ],
  "n3-w5": [
    { x: 1101, y: 656, z: 0 },
    { x: 1134, y: 656, z: 1.95 },
  ],
};
interface Spot {
  x: number;
  y: number;
  z: number;
}

const named = <T>(kinds: readonly string[], build: (from: NodeId, to: NodeId) => T) =>
  new Map(
    SHORTCUTS.filter((edge) => kinds.includes(edge.kind)).map((edge) => [
      `${edge.from}-${edge.to}`,
      build(edge.from, edge.to),
    ]),
  );

export const ropes = named(["zipline", "gondola"], (from, to) => hang(from, to, onGround));
export const ladders = named(["ladder"], (from, to): Ladder => {
  const [foot, head] = LADDERS[`${from}-${to}`]!;
  return { foot: new Vector3(...toWorld(foot)), head: new Vector3(...toWorld(head)) };
});

export type Path = (out: Vector3, from: Vector3, to: Vector3, t: number) => void;

/** From the feet of a traveller up to the rope. */
export const HANG = 1.55;
const TAKE_OFF = 0.12;
const spot = new Vector3();

/** Hops up to the rope, slides along it and drops off at the other end. */
export const slide =
  (rope: Rope, back: boolean): Path =>
  (out, from, to, t) => {
    const eased = MathUtils.smoothstep(t, 0, 1);
    out.lerpVectors(from, to, eased);
    rope.at(spot, back ? 1 - eased : eased);
    spot.y -= HANG;
    out.lerp(spot, Math.min(1, Math.min(t, 1 - t) / TAKE_OFF));
  };

/** A climber keeps their body this far in front of the rungs. */
const ARM = 0.24;
const [START, END] = [0.2, 0.84];

/** Walks to the ladder, climbs it rung by rung, and walks on. */
export const climb = ({ foot, head }: Ladder): Path => {
  const away = new Vector3(foot.x - head.x, 0, foot.z - head.z).setLength(ARM);
  const [low, high] = [foot.clone().add(away), head.clone().add(away)];
  return (out, from, to, t) => {
    const up = to.y > from.y;
    const [first, last] = up ? [low, high] : [high, low];
    if (t < START) out.lerpVectors(from, spot.copy(first).setY(from.y), t / START);
    else if (t > END) out.lerpVectors(spot.copy(last).setY(to.y), to, (t - END) / (1 - END));
    else {
      const along = (t - START) / (END - START);
      out.lerpVectors(first, last, along);
      out.y = from.y + (to.y - from.y) * along + Math.abs(Math.sin(along * Math.PI * 5)) * 0.05;
    }
  };
};
