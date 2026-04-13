import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, useState } from "react";
import type { Group } from "three";
import type { NodeId } from "../board/board";
import { getNode, toWorld } from "../board/board";
import type { Obstacle, ObstacleKind } from "../engine";
import { model } from "./kit";
import { Inked } from "./toon";

const OBSTACLES: Record<ObstacleKind, () => ReturnType<typeof model>> = {
  trap: () =>
    model((kit) => {
      kit.box(0.7, 0.06, 0.12, "#474b54", { at: [0, 0.05, 0] });
      kit.tube(0.13, 0.13, 0.06, "#7b8088", { at: [0, 0.08, 0] }, 8);
      for (const side of [-1, 1]) {
        for (let i = 0; i <= 6; i++) {
          const angle = (i / 6) * Math.PI;
          const at = [Math.cos(angle) * 0.36, 0.1 + Math.sin(angle) * 0.14, side * Math.sin(angle) * 0.3] as const;
          kit.box(0.14, 0.07, 0.07, "#8e939b", { at, turn: [0, side * -angle + Math.PI / 2, 0] });
          kit.cone(0.045, 0.16, "#c9ced6", { at: [at[0], at[1] + 0.1, at[2]], turn: [side * -0.4, 0, 0] }, 4);
        }
      }
    }),
  vomit: () =>
    model((kit) => {
      for (let i = 0; i < 9; i++) {
        const angle = i * 2.4;
        const reach = i === 0 ? 0 : 0.22 + (i % 3) * 0.12;
        kit.ball(i === 0 ? 0.34 : 0.16 - (i % 3) * 0.03, i % 2 ? "#46c81f" : "#63ea34", {
          at: [Math.cos(angle) * reach, 0.07, Math.sin(angle) * reach],
          size: [1, 0.32, 1],
          rough: 0.03,
        });
      }
      kit.ball(0.07, "#b6ff8a", { at: [0.1, 0.18, 0.08] });
      kit.ball(0.05, "#b6ff8a", { at: [-0.14, 0.16, 0.1] });
    }),
  boulder: () =>
    model((kit) => {
      kit.ball(0.5, "#75736a", { at: [0, 0.42, 0], size: [1.05, 0.9, 0.95], rough: 0.09 });
      kit.ball(0.2, "#5b5a54", { at: [0.42, 0.14, 0.2], rough: 0.04 });
      kit.ball(0.14, "#5b5a54", { at: [-0.4, 0.1, 0.28], rough: 0.03 });
    }),
  tree: () =>
    model((kit) => {
      kit.beam([-0.95, 0.24, 0.1], [0.75, 0.24, -0.08], 0.2, "#6b4a33", 7, 0.75);
      kit.tube(0.15, 0.15, 0.04, "#c39a6b", { at: [0.77, 0.24, -0.08], turn: [0, 0, Math.PI / 2] }, 7);
      for (const [y, z] of [
        [0.45, 0.25],
        [0.1, 0.4],
        [0.4, -0.15],
        [0.12, -0.2],
      ] as const) {
        kit.beam([-0.9, 0.24, 0.1], [-1.25, y, z], 0.06, "#4c3425", 4, 0.4);
      }
      kit.beam([0.1, 0.34, 0], [0.3, 0.78, 0.15], 0.05, "#6b4a33", 4, 0.5);
      kit.ball(0.17, "#2f6b45", { at: [0.32, 0.82, 0.16], rough: 0.05 });
    }),
};

const obstacleModels = new Map<ObstacleKind, ReturnType<typeof model>>();
const obstacleModel = (kind: ObstacleKind) => {
  const known = obstacleModels.get(kind) ?? OBSTACLES[kind]();
  obstacleModels.set(kind, known);
  return known;
};

/** Traps snap open; boulders and trees drop from the sky. */
export function ObstaclePiece({ node, kind }: Obstacle) {
  const ref = useRef<Group>(null);
  const age = useRef(0);
  const falls = kind === "boulder" || kind === "tree";
  const at = toWorld(getNode(node));
  useFrame((_, delta) => {
    if (!ref.current || age.current >= 1) return;
    age.current = Math.min(1, age.current + delta * 1.8);
    const t = age.current;
    ref.current.position.y = at[1] + 0.06 + (falls ? (1 - t * t) * 6 : 0);
    ref.current.scale.setScalar(falls ? 1 : Math.min(1, t * 1.2 + Math.sin(t * Math.PI) * 0.2));
  });
  return (
    <group ref={ref} position={[at[0], at[1] + 0.06, at[2]]} dispose={null}>
      <Inked geometry={obstacleModel(kind)} fine />
    </group>
  );
}

interface TargetProps {
  node: NodeId;
  color: string;
  aimed: boolean;
  onPick: (node: NodeId) => void;
}

/** A pulsing arrow over a node the player can choose. The whole column is clickable, which helps on phones. */
export function Target({ node, color, aimed, onPick }: TargetProps) {
  const ref = useRef<Group>(null);
  const [pointed, setPointed] = useState(false);
  const hot = pointed || aimed;
  const [x, y, z] = useMemo(() => toWorld(getNode(node)), [node]);
  const isHouse = getNode(node).kind === "house";
  const lift = isHouse ? 2.9 : 1.05;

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
          setPointed(true);
        }}
        onPointerOut={() => {
          document.body.style.cursor = "";
          setPointed(false);
        }}
      >
        <cylinderGeometry args={[0.85, 0.85, lift + 0.8, 10]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      <group ref={ref}>
        <mesh rotation={[Math.PI, 0, 0]} scale={hot ? 1.3 : 1}>
          <coneGeometry args={[0.24, 0.42, 4]} />
          <meshBasicMaterial color={color} />
        </mesh>
        <mesh rotation={[Math.PI, 0, 0]} scale={hot ? 1.62 : 1.28} position={[0, 0.01, 0]}>
          <coneGeometry args={[0.24, 0.42, 4]} />
          <meshBasicMaterial color="#050407" side={1} />
        </mesh>
      </group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.1, isHouse ? 0.9 : 0]}>
        <ringGeometry args={[0.6, hot ? 0.86 : 0.76, 24]} />
        <meshBasicMaterial color={color} transparent opacity={0.9} depthWrite={false} />
      </mesh>
    </group>
  );
}
