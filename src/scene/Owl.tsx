import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Group } from "three";
import { useReducedMotion } from "../ui/useMedia";
import { model } from "./kit";
import { once } from "./once";
import { Inked } from "./toon";

const owlBody = once(() =>
  model((kit) => {
    kit.ball(0.2, "#8d6a4a", { at: [0, 0.2, 0], size: [0.95, 1.2, 0.9], rough: 0.02 });
    kit.ball(0.13, "#dcc39c", { at: [0, 0.18, 0.1], size: [0.9, 1.15, 0.7] });
    for (const side of [-1, 1]) {
      kit.ball(0.12, "#6b4e36", { at: [side * 0.17, 0.2, -0.02], size: [0.45, 1.3, 0.9] });
      kit.ball(0.04, "#e8a33a", { at: [side * 0.07, 0.01, 0.12] });
    }
  }),
);
const owlHead = once(() =>
  model((kit) => {
    kit.ball(0.19, "#8d6a4a", { at: [0, 0.05, 0], size: [1.1, 0.88, 0.95] });
    for (const side of [-1, 1]) {
      kit.cone(0.06, 0.15, "#6b4e36", { at: [side * 0.13, 0.22, 0], turn: [0, 0, side * -0.35] }, 4);
      kit.ball(0.085, "#f4e3bd", { at: [side * 0.08, 0.06, 0.13], size: [1, 1, 0.5] });
      kit.ink(0, () => kit.ball(0.045, "#17131a", { at: [side * 0.08, 0.06, 0.175], size: [1, 1, 0.6] }));
    }
    kit.cone(0.035, 0.08, "#e8a33a", { at: [0, 0, 0.19], turn: [Math.PI / 2 + 0.4, 0, 0] }, 4);
  }),
);

/** An owl that did not leave when its tree fell. It looks around, one stiff turn at a time. */
export function Owl() {
  const head = useRef<Group>(null);
  const calm = useReducedMotion();
  useFrame(({ clock }, delta) => {
    if (!head.current || calm) return;
    const look = Math.sin(Math.floor(clock.elapsedTime / 2.3) * 2.4) * 1.7;
    head.current.rotation.y += (look - head.current.rotation.y) * Math.min(1, delta * 9);
  });
  return (
    <group position={[0.28, 0.8, 0]} rotation={[0, 0.35, 0]}>
      <Inked geometry={owlBody()} fine />
      <group ref={head} position={[0, 0.42, 0]}>
        <Inked geometry={owlHead()} fine />
      </group>
    </group>
  );
}
