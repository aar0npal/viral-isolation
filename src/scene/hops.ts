import type { Quaternion, Vector3 } from "three";
import type { EdgeKind, NodeId } from "../board/board";
import { linksFrom } from "../board/board";
import { rideBetween } from "./pier/lines";
import { climb, ladders, ropes, slide } from "./spans";

/** What carries a piece on its way. */
export type Vehicle = "boat" | "gondola" | "cabin" | "car" | "swan";

/** One move between two nodes, as the eye sees it. */
export interface Hop {
  to: Vector3;
  seconds: number;
  /** Swaps, summons, shoves and tunnels jump there instead of walking. */
  warp: boolean;
  /** Puts `out` where the piece is, `t` of the way from `from`. */
  path: (out: Vector3, from: Vector3, to: Vector3, t: number) => void;
  /** Which way the piece is turned, on rides that have their own idea of up or ahead. */
  turn?: (out: Quaternion, t: number) => void;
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

function sail(out: Vector3, from: Vector3, to: Vector3, t: number) {
  out.lerpVectors(from, to, t * t * (3 - 2 * t));
  out.y += Math.sin(t * Math.PI * 6) * 0.03 - Math.min(1, Math.min(t, 1 - t) * 6) * 0.1;
}

const walk = { seconds: 0.3, warp: false, path: arc(0.28), strides: 1, lean: 0 };
const KINDS: Record<EdgeKind, Omit<Hop, "to">> = {
  path: walk,
  gate: walk,
  ladder: { seconds: 0.95, warp: false, path: arc(0), strides: 4, lean: 0.12 },
  zipline: { seconds: 1.15, warp: false, path: arc(0), strides: 0.5, lean: 0.4 },
  gondola: { seconds: 1.3, warp: false, path: arc(0), strides: 0, lean: 0, vehicle: "gondola" },
  boat: { seconds: 1.1, warp: false, path: sail, strides: 0, lean: 0, vehicle: "boat" },
  cliff: { seconds: 0.75, warp: false, path: arc(1.1), strides: 1, lean: -0.2 },
  wheel: walk,
  coaster: walk,
  slide: walk,
  tunnel: { seconds: 0.9, warp: true, path: arc(0), strides: 0, lean: 0 },
};
const JUMP: Omit<Hop, "to"> = { seconds: 0.5, warp: true, path: arc(0), strides: 0, lean: 0 };

/** Ropes and ladders of the village each lead their own way. */
function guided(from: NodeId, to: NodeId): Hop["path"] | null {
  const [there, back] = [`${from}-${to}`, `${to}-${from}`];
  const ladder = ladders.get(there) ?? ladders.get(back);
  if (ladder) return climb(ladder);
  const rope = ropes.get(there) ?? ropes.get(back);
  return rope ? slide(rope, ropes.has(back)) : null;
}

export function hopBetween(from: NodeId, to: NodeId, target: Vector3): Hop {
  const link = linksFrom(from).find((option) => option.to === to);
  const hop = link ? KINDS[link.kind] : JUMP;
  return { ...hop, path: guided(from, to) ?? hop.path, ...rideBetween(from, to), to: target };
}

/** A small step aside, when the crowd on a node changes. */
export const shuffle = (to: Vector3): Hop => ({ ...walk, path: arc(0.05), seconds: 0.2, to });
