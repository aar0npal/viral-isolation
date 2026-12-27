import { useFrame } from "@react-three/fiber";
import { useRef, useState } from "react";
import type { Mesh, MeshBasicMaterial } from "three";
import { AdditiveBlending, DoubleSide } from "three";
import type { NodeId } from "../board/board";
import { getNode, linksFrom, toWorld } from "../board/board";
import type { Routes } from "../engine";
import { useMedia } from "../ui/useMedia";
import { groundNumber } from "./signs";
import { OVER } from "./Targets";

/** Ziplines and tunnels use up the whole roll. */
const drains = (path: readonly NodeId[], at: number) =>
  at > 0 && linksFrom(path[at - 1]!).some((link) => link.to === path[at] && link.cost === "drain");

interface RouteTargetsProps {
  routes: Routes;
  /** Steps left before the walk. */
  steps: number;
  color: string;
  /** Nodes with something lying on them, so the marks go on top. */
  blocked: ReadonlySet<NodeId>;
  /** Where a finger pointed first. A second tap goes there. */
  aim: NodeId | null;
  onAim: (node: NodeId) => void;
  onPick: (node: NodeId) => void;
}

/** Marks everything the roll can reach beyond the next step. Pointing at a node shows the way there and counts the steps down. A finger cannot point, so its first tap does. */
export function RouteTargets({ routes, steps, color, blocked, aim, onAim, onPick }: RouteTargetsProps) {
  const [hot, setHot] = useState<NodeId | null>(null);
  const touch = useMedia("(pointer: coarse)");
  const goal = aim ?? hot;
  const path = (goal && routes.get(goal)) || [];
  return [...routes]
    .filter(([node, way]) => way.length > 1 || node === aim)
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
              // The end of a drag is no tap.
              if (event.delta > 10) return;
              if (!touch || aim === node) onPick(node);
              else onAim(node);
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
            <cylinderGeometry args={[touch ? 1 : 0.75, touch ? 1 : 0.75, isHouse ? 2 : 0.6, 8]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          <mesh
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, blocked.has(node) ? OVER : 0.1, isHouse ? 0.9 : 0]}
            scale={onPath ? 2.4 : touch ? 1.5 : 1}
          >
            {/* A dark edge, or the dot is lost on a pale node. */}
            <mesh position={[0, 0, -0.005]}>
              <circleGeometry args={[isHouse ? 0.34 : 0.235, 20]} />
              <meshBasicMaterial color="#050407" depthWrite={false} />
            </mesh>
            <circleGeometry args={[isHouse ? 0.26 : 0.17, 20]} />
            <meshBasicMaterial color={color} transparent depthWrite={false} />
          </mesh>
          {node === aim && <Goal color={color} height={isHouse ? 2.9 : blocked.has(node) ? 1.3 + OVER : 1.3} />}
          {onPath && (
            <sprite
              position={[0, blocked.has(node) ? OVER + 0.25 : 0.35, isHouse ? 0.9 : 0]}
              scale={0.8}
              renderOrder={2}
            >
              <spriteMaterial map={groundNumber(drains(path, at) ? 0 : steps - at - 1)} depthTest={false} />
            </sprite>
          )}
        </group>
      );
    });
}

const BEAM = 5;

/** A bouncing arrow in a beam of light over the node to land on, until the player confirms. */
function Goal({ color, height }: { color: string; height: number }) {
  const arrow = useRef<Mesh>(null);
  const beam = useRef<Mesh>(null);
  useFrame(({ clock }) => {
    if (!arrow.current || !beam.current) return;
    arrow.current.position.y = height + Math.abs(Math.sin(clock.elapsedTime * 5)) * 0.35;
    (beam.current.material as MeshBasicMaterial).opacity = 0.32 + Math.sin(clock.elapsedTime * 5) * 0.1;
  });
  return (
    <>
      <mesh ref={arrow} rotation={[Math.PI, 0, 0]} renderOrder={3}>
        <coneGeometry args={[0.5, 0.9, 4]} />
        <meshBasicMaterial color={color} depthTest={false} transparent />
      </mesh>
      <mesh ref={beam} position={[0, BEAM / 2, 0]} raycast={() => null}>
        <cylinderGeometry args={[1, 0.8, BEAM, 24, 1, true]} />
        <meshBasicMaterial color={color} transparent side={DoubleSide} blending={AdditiveBlending} depthWrite={false} />
      </mesh>
    </>
  );
}
