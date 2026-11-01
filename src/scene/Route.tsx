import { useState } from "react";
import type { NodeId } from "../board/board";
import { getNode, linksFrom, toWorld } from "../board/board";
import type { Routes } from "../engine";
import { groundNumber } from "./signs";

/** Ziplines and tunnels use up the whole roll. */
const drains = (path: readonly NodeId[], at: number) =>
  at > 0 && linksFrom(path[at - 1]!).some((link) => link.to === path[at] && link.cost === "drain");

interface RouteTargetsProps {
  routes: Routes;
  /** Steps left before the walk. */
  steps: number;
  color: string;
  onPick: (node: NodeId) => void;
}

/** Marks everything the roll can reach beyond the next step. Pointing at a node shows the way there and counts the steps down. */
export function RouteTargets({ routes, steps, color, onPick }: RouteTargetsProps) {
  const [hot, setHot] = useState<NodeId | null>(null);
  const path = (hot && routes.get(hot)) || [];
  return [...routes]
    .filter(([, way]) => way.length > 1)
    .map(([node]) => {
      const [x, y, z] = toWorld(getNode(node));
      const isHouse = getNode(node).kind === "house";
      const at = path.indexOf(node);
      const onPath = at >= 0;
      return (
        <group key={node} position={[x, y, z]}>
          <mesh
            position={[0, isHouse ? 1 : 0.3, 0]}
            onClick={(event) => {
              event.stopPropagation();
              document.body.style.cursor = "";
              onPick(node);
            }}
            onPointerOver={(event) => {
              event.stopPropagation();
              document.body.style.cursor = "pointer";
              setHot(node);
            }}
            onPointerOut={() => {
              document.body.style.cursor = "";
              setHot((now) => (now === node ? null : now));
            }}
          >
            <cylinderGeometry args={[0.75, 0.75, isHouse ? 2 : 0.6, 8]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.1, isHouse ? 0.9 : 0]} scale={onPath ? 2.4 : 1}>
            <circleGeometry args={[isHouse ? 0.26 : 0.17, 20]} />
            <meshBasicMaterial color={color} transparent opacity={onPath ? 1 : 0.75} depthWrite={false} />
          </mesh>
          {onPath && (
            <sprite position={[0, 0.35, isHouse ? 0.9 : 0]} scale={0.8} renderOrder={2}>
              <spriteMaterial map={groundNumber(drains(path, at) ? 0 : steps - at - 1)} depthTest={false} />
            </sprite>
          )}
        </group>
      );
    });
}
