import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Group } from "three";
import { getNode, toWorld } from "../board/board";
import type { Survivor } from "../engine";
import { Ghost } from "./Ghost";
import { hatGeometry } from "./hats";
import { model } from "./kit";
import { Inked } from "./toon";
import { once } from "./once";

const buildStone = once(() =>
  model((kit) => {
    kit.box(0.5, 0.5, 0.14, "#8a8794", { at: [0, 0.3, 0], rough: 0.015 });
    kit.tube(0.25, 0.25, 0.14, "#8a8794", { at: [0, 0.55, 0], turn: [Math.PI / 2, 0, 0] }, 10);
    kit.box(0.05, 0.26, 0.02, "#4c4a57", { at: [0, 0.46, 0.075] });
    kit.box(0.17, 0.05, 0.02, "#4c4a57", { at: [0, 0.5, 0.075] });
    kit.ball(0.34, "#4a3a30", { at: [0, 0.03, 0.22], size: [1, 0.35, 1.3], rough: 0.04 });
    for (const x of [-0.2, 0.22]) kit.cone(0.05, 0.16, "#3f7a45", { at: [x, 0.1, 0.12], turn: [0, 0, x] }, 4);
  }),
);

/** Rises beside the node where a survivor fell. They keep their hat. */
export function Grave({ survivor }: { survivor: Survivor }) {
  const stone = buildStone();
  const hat = hatGeometry(survivor.hat);
  const ref = useRef<Group>(null);
  const [x, y, z] = toWorld(getNode(survivor.pos));
  const risen = useRef(0);
  useFrame((_, delta) => {
    if (!ref.current || risen.current >= 1) return;
    risen.current = Math.min(1, risen.current + delta * 1.2);
    ref.current.position.y = y - (1 - risen.current) ** 2 * 1.1;
  });
  return (
    <group ref={ref} position={[x + 0.85, y - 1.1, z - 0.2]} scale={1.35} rotation={[0, -0.25, 0.06]} dispose={null}>
      <Inked geometry={stone} fine />
      <Ghost seed={survivor.look} />
      {hat && (
        <group position={[0, 0.22, 0]}>
          <Inked geometry={hat} fine />
        </group>
      )}
    </group>
  );
}
