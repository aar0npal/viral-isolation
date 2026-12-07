import { useMemo } from "react";
import { Matrix4, Quaternion, Vector3 } from "three";
import type { NodeId } from "../board/board";
import { getNode, linksFrom, toWorld } from "../board/board";

const PRINTS = 3;
/** Paths next to each other, in foot widths. */
const LANE = 1.6;
const UP = new Vector3(0, 1, 0);

/** Where each foot fell between the nodes of a walk. Jumps and tunnels leave no prints. */
export function footprints(trail: readonly NodeId[], lane: number): Matrix4[] {
  return trail.slice(1).flatMap((to, i) => {
    const from = trail[i]!;
    const link = linksFrom(from).find((option) => option.to === to);
    if (link?.kind !== "path" && link?.kind !== "gate") return [];
    const [start, end] = [new Vector3(...toWorld(getNode(from))), new Vector3(...toWorld(getNode(to)))];
    const way = end.clone().sub(start);
    const turn = new Quaternion().setFromAxisAngle(UP, Math.atan2(way.x, way.z));
    const side = new Vector3(way.z, 0, -way.x).setLength(0.1);
    return Array.from({ length: PRINTS }, (_, foot) => {
      const at = start.clone().addScaledVector(way, 0.36 + foot * 0.14);
      return new Matrix4().compose(
        at.addScaledVector(side, (foot % 2 ? 1 : -1) + lane * LANE).setY(at.y + 0.09),
        turn,
        SIZE,
      );
    });
  });
}
const SIZE = new Vector3(0.07, 0.015, 0.13);

interface TrailProps {
  trail: readonly NodeId[];
  color: string;
  /** Moves the prints sideways, so several paths can share a road. */
  lane?: number;
}

/** Footprints, so everyone can see where a piece came from. */
export function Trail({ trail, color, lane = 0 }: TrailProps) {
  const prints = useMemo(() => footprints(trail, lane), [trail, lane]);
  if (prints.length === 0) return null;
  return (
    <instancedMesh
      key={prints.length}
      args={[undefined, undefined, prints.length]}
      frustumCulled={false}
      onUpdate={(mesh) => {
        prints.forEach((print, i) => mesh.setMatrixAt(i, print));
        mesh.instanceMatrix.needsUpdate = true;
      }}
    >
      <sphereGeometry args={[1, 8, 6]} />
      <meshBasicMaterial color={color} transparent opacity={0.85} />
    </instancedMesh>
  );
}
