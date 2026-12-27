import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Group, Mesh } from "three";
import { AdditiveBlending, DoubleSide } from "three";
import type { NodeId } from "../board/board";
import { getNode, houseNode, toWorld } from "../board/board";
import type { GameView } from "../engine";
import { isActive, isSurvivor, mapOf, mayEnter, survivors } from "../engine";
import { model } from "./kit";
import { Inked } from "./toon";
import { once } from "./once";

const buildCard = once(() =>
  model((kit) => {
    kit.box(0.62, 0.4, 0.05, "#d8cf3a");
    kit.box(0.62, 0.09, 0.06, "#2d2a38", { at: [0, 0.09, 0] });
    kit.box(0.16, 0.12, 0.06, "#c4161c", { at: [-0.16, -0.09, 0] });
  }),
);

/** A keycard turning above a house whose secret is out. */
function Keycard({ node }: { node: NodeId }) {
  const geometry = buildCard();
  const ref = useRef<Group>(null);
  const [x, y, z] = toWorld(getNode(node));
  useFrame(({ clock }) => {
    if (!ref.current) return;
    ref.current.rotation.y = clock.elapsedTime * 1.6;
    ref.current.position.y = y + 3.05 + Math.sin(clock.elapsedTime * 2.2) * 0.1;
  });
  return (
    <group ref={ref} position={[x, y + 3, z]}>
      <Inked geometry={geometry} fine castShadow={false} />
    </group>
  );
}

/** A column of light over the place somebody has to reach. */
function Beam({ node, color }: { node: NodeId; color: string }) {
  const ref = useRef<Mesh>(null);
  useFrame(({ clock }) => {
    if (ref.current) ref.current.scale.x = ref.current.scale.z = 1 + Math.sin(clock.elapsedTime * 2.4) * 0.12;
  });
  const [x, y, z] = toWorld(getNode(node));
  return (
    <mesh ref={ref} position={[x, y + 4, z]}>
      <cylinderGeometry args={[0.5, 0.75, 8, 20, 1, true]} />
      <meshBasicMaterial
        color={color}
        transparent
        opacity={0.22}
        side={DoubleSide}
        blending={AdditiveBlending}
        depthWrite={false}
      />
    </mesh>
  );
}

/** Points at what matters now: announced keycards, and the exit once somebody can use it. */
export function Goals({ view }: { view: GameView }) {
  const map = mapOf(view);
  const active = survivors(view).filter(isActive);
  const running = active.filter((survivor) => !survivor.infected);
  const viewer = view.viewer === null ? undefined : view.players[view.viewer];
  // Only announced houses are known here. The view hides the others as house 0.
  const hidden = active.filter((s) => mayEnter(view, s) && s.keycardHouse > 0 && !s.visited.includes(s.keycardHouse));
  const mayLeave = viewer && isSurvivor(viewer) ? [viewer].filter((s) => running.includes(s)) : running;
  const exitOpen = view.gateOpen ? mayLeave.length > 0 : mayLeave.some((s) => s.keycards > 0);
  return (
    <>
      {hidden.map((s) => (
        <Keycard key={s.id} node={houseNode(map.id, s.keycardHouse).id} />
      ))}
      {exitOpen && <Beam node={map.exit} color="#ffe86a" />}
    </>
  );
}
