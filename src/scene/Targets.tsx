import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, useState } from "react";
import type { Group } from "three";
import { Vector3 } from "three";
import type { NodeId } from "../board/board";
import { getNode, toWorld } from "../board/board";
import { compass } from "../board/compass";
import { keyFor, keyLabel } from "../ui/keymap";
import { useSettings } from "../ui/settings";
import { useMedia } from "../ui/useMedia";
import { useShortcuts } from "../ui/useShortcut";
import { keycap } from "./signs";

/** The camera turns smoothly, but the keys only change in steps this big. */
const TURN_STEP = Math.PI / 12;
/** How high the marks float over a fallen tree or a boulder. */
export const OVER = 1.25;
const looking = new Vector3();

/** How far the camera has turned around the board, in steps. */
function useCameraTurn() {
  const [turn, setTurn] = useState(0);
  useFrame(({ camera }) => {
    camera.getWorldDirection(looking);
    setTurn(Math.round(Math.atan2(-looking.x, -looking.z) / TURN_STEP) * TURN_STEP);
  });
  return turn;
}

interface TargetsProps {
  /** Where the walk, the push or the spit starts. */
  from: NodeId;
  nodes: readonly NodeId[];
  color: string;
  /** Nodes with something lying on them, so the marks go on top. */
  blocked: ReadonlySet<NodeId>;
  onPick: (node: NodeId) => void;
}

/** The nodes a player may pick right now. Each wears the key that picks it, wherever there are keys. */
export function Targets({ from, nodes, color, blocked, onPick }: TargetsProps) {
  const hasKeys = useMedia("(pointer: fine)");
  const { keys } = useSettings();
  const turn = useCameraTurn();
  const ways = useMemo(() => compass(from, nodes, turn), [from, nodes, turn]);
  useShortcuts(Object.fromEntries([...ways].map(([node, way]) => [way, () => onPick(node)])));
  return nodes.map((node) => {
    const way = ways.get(node);
    const cap = hasKeys && way ? keyLabel(keyFor(way, keys)) : null;
    return <Target key={node} node={node} color={color} cap={cap} blocked={blocked.has(node)} onPick={onPick} />;
  });
}

interface TargetProps {
  node: NodeId;
  color: string;
  /** The key that picks this node, shown instead of the arrow. */
  cap: string | null;
  blocked: boolean;
  onPick: (node: NodeId) => void;
}

/** A pulsing arrow over a node the player can choose. The whole column is clickable, which helps on phones. */
function Target({ node, color, cap, blocked, onPick }: TargetProps) {
  const ref = useRef<Group>(null);
  const [hot, setHot] = useState(false);
  const [x, y, z] = useMemo(() => toWorld(getNode(node)), [node]);
  const isHouse = getNode(node).kind === "house";
  const lift = isHouse ? 2.9 : blocked ? 1.05 + OVER : 1.05;

  useFrame(({ clock }) => {
    if (ref.current) ref.current.position.y = lift + Math.sin(clock.elapsedTime * 5) * 0.12;
  });

  return (
    <group position={[x, y, z]}>
      <mesh
        position={[0, lift / 2, 0]}
        onClick={(event) => {
          event.stopPropagation();
          document.body.style.cursor = "";
          onPick(node);
        }}
        onPointerOver={(event) => {
          event.stopPropagation();
          document.body.style.cursor = "pointer";
          setHot(true);
        }}
        onPointerOut={() => {
          document.body.style.cursor = "";
          setHot(false);
        }}
      >
        <cylinderGeometry args={[0.85, 0.85, lift + 0.8, 10]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      <group ref={ref}>
        {cap ? (
          <sprite scale={hot ? 1.15 : 0.95} renderOrder={2}>
            <spriteMaterial map={keycap(cap)} depthTest={false} />
          </sprite>
        ) : (
          <>
            <mesh rotation={[Math.PI, 0, 0]} scale={hot ? 1.3 : 1}>
              <coneGeometry args={[0.24, 0.42, 4]} />
              <meshBasicMaterial color={color} />
            </mesh>
            <mesh rotation={[Math.PI, 0, 0]} scale={hot ? 1.62 : 1.28} position={[0, 0.01, 0]}>
              <coneGeometry args={[0.24, 0.42, 4]} />
              <meshBasicMaterial color="#050407" side={1} />
            </mesh>
          </>
        )}
      </group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, blocked ? OVER : 0.1, isHouse ? 0.9 : 0]}>
        <ringGeometry args={[0.6, hot ? 0.86 : 0.76, 24]} />
        <meshBasicMaterial color={color} transparent opacity={0.9} depthWrite={false} />
      </mesh>
    </group>
  );
}
