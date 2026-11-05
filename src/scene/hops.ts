import { Vector3 } from "three";
import type { EdgeKind, NodeId } from "../board/board";
import { linksFrom } from "../board/board";
import { ROPE_HEIGHT } from "./layout";

/** What carries a piece on its way. */
export type Vehicle = "boat" | "gondola";

/** One move between two nodes, as the eye sees it. */
export interface Hop {
  to: Vector3;
  seconds: number;
  /** Swaps, summons, shoves and tunnels jump there instead of walking. */
  warp: boolean;
  /** Puts `out` where the piece is, `t` of the way from `from`. */
  path: (out: Vector3, from: Vector3, to: Vector3, t: number) => void;
  /** Steps taken on the way. */
  strides: number;
  /** How far the body leans back. */
  lean: number;
  vehicle?: Vehicle;
}

const arc = (height: number) => (out: Vector3, from: Vector3, to: Vector3, t: number) => {
  out.lerpVectors(from, to, t);
  out.y += Math.sin(t * Math.PI) * height;
};

/** Ladders stand between these two points of the way, as `spanLadder` builds them. */
const FOOT = 0.3;
const HEAD = 0.72;
/** Walks to the ladder, climbs it rung by rung, and walks on. */
function climb(out: Vector3, from: Vector3, to: Vector3, t: number) {
  const up = to.y > from.y;
  const [start, end] = up ? [FOOT, HEAD] : [1 - HEAD, 1 - FOOT];
  const onLadder = Math.min(1, Math.max(0, (t - 0.16) / 0.7));
  const along =
    t < 0.16 ? (t / 0.16) * start : t > 0.86 ? end + ((t - 0.86) / 0.14) * (1 - end) : start + onLadder * (end - start);
  out.lerpVectors(from, to, along);
  out.y = from.y + (to.y - from.y) * onLadder + Math.abs(Math.sin(onLadder * Math.PI * 5)) * 0.05;
}

/** Hangs below the rope, which sags in the middle. */
function glide(out: Vector3, from: Vector3, to: Vector3, t: number) {
  const eased = t * t * (3 - 2 * t);
  out.lerpVectors(from, to, eased);
  out.y += Math.sin(eased * Math.PI) * 0.12 + Math.min(1, Math.min(t, 1 - t) * 8) * (ROPE_HEIGHT - 1.05);
}

function sail(out: Vector3, from: Vector3, to: Vector3, t: number) {
  out.lerpVectors(from, to, t * t * (3 - 2 * t));
  out.y += Math.sin(t * Math.PI * 6) * 0.03 - Math.min(1, Math.min(t, 1 - t) * 6) * 0.1;
}

const walk = { seconds: 0.3, warp: false, path: arc(0.28), strides: 1, lean: 0 };
const KINDS: Record<EdgeKind, Omit<Hop, "to">> = {
  path: walk,
  gate: walk,
  ladder: { seconds: 0.95, warp: false, path: climb, strides: 4, lean: 0.12 },
  zipline: { seconds: 1.15, warp: false, path: glide, strides: 0.5, lean: 0.4 },
  gondola: { seconds: 1.3, warp: false, path: glide, strides: 0, lean: 0, vehicle: "gondola" },
  boat: { seconds: 1.1, warp: false, path: sail, strides: 0, lean: 0, vehicle: "boat" },
  cliff: { seconds: 0.75, warp: false, path: arc(1.1), strides: 1, lean: -0.2 },
  tunnel: { seconds: 0.9, warp: true, path: arc(0), strides: 0, lean: 0 },
};
const JUMP: Omit<Hop, "to"> = { seconds: 0.5, warp: true, path: arc(0), strides: 0, lean: 0 };

export function hopBetween(from: NodeId, to: NodeId, target: Vector3): Hop {
  const link = linksFrom(from).find((option) => option.to === to);
  return { ...(link ? KINDS[link.kind] : JUMP), to: target };
}

/** A small step aside, when the crowd on a node changes. */
export const shuffle = (to: Vector3): Hop => ({ ...walk, path: arc(0.05), seconds: 0.2, to });
