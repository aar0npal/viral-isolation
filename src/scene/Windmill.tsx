import { useFrame } from "@react-three/fiber";
import { useRef, useState } from "react";
import type { Group } from "three";
import { MathUtils } from "three";
import { sfx } from "../audio/audio";
import { model } from "./kit";
import { once } from "./once";
import { onGround } from "./terrain";
import { Inked } from "./toon";

const AT = onGround(130, 405);
const HUB = 1.95;
/** Radians a second in a light breeze, and after somebody gave the sails a push. */
const BREEZE = 0.5;
const PUSHED = 7;

const buildTower = once(() =>
  model((kit) => {
    kit.tube(0.62, 0.68, 0.24, "#6b6570", { at: [0, 0.1, 0], rough: 0.02 }, 8);
    kit.tube(0.36, 0.56, 1.5, "#8a6a4d", { at: [0, 0.95, 0], rough: 0.015 }, 8);
    for (const y of [0.5, 1, 1.45]) kit.tube(0.6 - y * 0.14, 0.62 - y * 0.14, 0.05, "#5a4031", { at: [0, y, 0] }, 8);
    kit.cone(0.5, 0.5, "#8f2f2c", { at: [0, 1.95, 0] }, 8);
    kit.box(0.24, 0.42, 0.06, "#2d2327", { at: [0, 0.42, 0.53], turn: [-0.13, 0, 0] });
    kit.box(0.16, 0.18, 0.05, "#e2c02c", { at: [0, 1.2, 0.42], turn: [-0.13, 0, 0] });
    kit.beam([0, HUB, 0.1], [0, HUB, 0.62], 0.05, "#5a4031", 6);
  }),
);

/** Four lattice sails. One lost its cloth long ago. */
const buildSails = once(() =>
  model((kit) => {
    kit.ball(0.1, "#5a4031", {}, 0);
    for (let i = 0; i < 4; i++) {
      kit.group({ turn: [0, 0, (i * Math.PI) / 2] }, () => {
        kit.beam([0, 0, 0], [0, 1.35, 0], 0.03, "#5a4031", 4);
        for (const y of [0.4, 0.7, 1, 1.3]) kit.beam([0, y, 0], [0.3, y, 0.03], 0.016, "#5a4031", 4);
        if (i !== 2) kit.box(0.26, 0.9, 0.015, "#cbbfa6", { at: [0.17, 0.86, 0], turn: [0, 0.1, 0], rough: 0.012 });
      });
    }
  }),
);

/** The old mill in the north-west still turns. Tap the sails to send them round. */
export function Windmill() {
  const sails = useRef<Group>(null);
  const speed = useRef(BREEZE);
  const [push] = useState(() => () => {
    speed.current = PUSHED;
    sfx.play("door");
  });
  useFrame((_, delta) => {
    speed.current = MathUtils.damp(speed.current, BREEZE, 0.6, delta);
    sails.current?.rotateZ(-speed.current * delta);
  });
  return (
    <group
      position={AT}
      rotation={[0, 0.5, 0]}
      dispose={null}
      onClick={(event) => {
        event.stopPropagation();
        push();
      }}
    >
      <Inked geometry={buildTower()} outside />
      <group ref={sails} position={[0, HUB, 0.62]}>
        <Inked geometry={buildSails()} fine />
      </group>
    </group>
  );
}
