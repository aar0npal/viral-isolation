import { useState } from "react";
import type { NodeId } from "../board/board";
import { getNode, toWorld } from "../board/board";
import type { Routes } from "../engine";

interface RouteTargetsProps {
  routes: Routes;
  aimed: NodeId | null;
  color: string;
  onPick: (node: NodeId) => void;
}

/** Marks everything the roll can reach beyond the next step. Pointing at a node shows the way there. */
export function RouteTargets({ routes, aimed, color, onPick }: RouteTargetsProps) {
  const [hot, setHot] = useState<NodeId | null>(null);
  const goal = hot ?? aimed;
  const path = (goal && routes.get(goal)) || [];
  return [...routes]
    .filter(([, way]) => way.length > 1)
    .map(([node]) => {
      const [x, y, z] = toWorld(getNode(node));
      const isHouse = getNode(node).kind === "house";
      const onPath = path.includes(node);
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
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.1, isHouse ? 0.9 : 0]} scale={onPath ? 1.7 : 1}>
            <circleGeometry args={[isHouse ? 0.26 : 0.17, 20]} />
            <meshBasicMaterial color={color} transparent opacity={onPath ? 1 : 0.75} depthWrite={false} />
          </mesh>
        </group>
      );
    });
}
