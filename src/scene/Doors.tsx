import { useFrame } from "@react-three/fiber";
import { useRef, useState } from "react";
import type { Group } from "three";
import type { MapId } from "../board/board";
import { houseNode, toWorld } from "../board/board";
import type { GameState } from "../engine";
import { mapOf } from "../engine";
import { houseTurn } from "./layout";
import { PALETTE } from "./props";

const SECONDS = 2.4;

/** The door of the house somebody searches swings open, and lets out light if there is something inside. */
export function Doors({ state }: { state: GameState }) {
  const [since] = useState(() => state.log.at(-1)?.id ?? 0);
  const visit = state.log.findLast((entry) => entry.type === "house");
  if (visit?.type !== "house" || visit.id <= since) return null;
  return <Door key={visit.id} map={mapOf(state).id} house={visit.house} lit={visit.found !== "nothing"} />;
}

function Door({ map, house, lit }: { map: MapId; house: number; lit: boolean }) {
  const hinge = useRef<Group>(null);
  const home = useRef<Group>(null);
  const age = useRef(0);
  useFrame((_, delta) => {
    if (!hinge.current || !home.current || age.current >= 1) return;
    age.current = Math.min(1, age.current + delta / SECONDS);
    const t = age.current;
    const open = Math.min(1, t * 5, (1 - t) * 7);
    hinge.current.rotation.y = -2 * open * (2 - open);
    home.current.visible = t < 1;
  });
  const node = houseNode(map, house);
  return (
    <group ref={home} position={toWorld(node)} rotation={[0, houseTurn(node.id), 0]}>
      <mesh position={[0, 0.36, 0.566]}>
        <planeGeometry args={[0.28, 0.5]} />
        <meshBasicMaterial color={lit ? "#ffc65c" : "#08070b"} />
      </mesh>
      <group ref={hinge} position={[-0.15, 0.36, 0.575]}>
        <mesh position={[0.15, 0, 0]}>
          <boxGeometry args={[0.3, 0.52, 0.035]} />
          <meshBasicMaterial color={PALETTE.wood} />
        </mesh>
        <mesh position={[0.15, 0, 0]} scale={[1.09, 1.05, 1.6]}>
          <boxGeometry args={[0.3, 0.52, 0.035]} />
          <meshBasicMaterial color="#050407" side={1} />
        </mesh>
      </group>
    </group>
  );
}
