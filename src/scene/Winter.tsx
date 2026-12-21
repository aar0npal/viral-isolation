import { useFrame } from "@react-three/fiber";
import { useRef, useState } from "react";
import type { Group } from "three";
import { sfx } from "../audio/audio";
import { NODES } from "../board/board";
import { Snow } from "./Atmosphere";
import { FairyTree } from "./FairyTree";
import { model } from "./kit";
import { once } from "./once";
import { Sled } from "./Sled";
import { onGround } from "./terrain";
import { Inked } from "./toon";

const SNOWMAN_AT = onGround(655, 1255);
const HATS_OFF_SECONDS = 1.1;

const buildSnowman = once(() =>
  model((kit) => {
    kit.ball(0.4, "#e6edf6", { at: [0, 0.28, 0], rough: 0.02 });
    kit.ball(0.29, "#eef3fa", { at: [0, 0.76, 0], rough: 0.015 });
    kit.ball(0.21, "#f4f7fc", { at: [0, 1.13, 0], rough: 0.01 });
    kit.cone(0.045, 0.24, "#e07a2c", { at: [0, 1.12, 0.28], turn: [Math.PI / 2, 0, 0] }, 5);
    for (const x of [-0.08, 0.08]) kit.ball(0.028, "#17151d", { at: [x, 1.19, 0.18] }, 0);
    for (const y of [0.66, 0.78, 0.9]) kit.ball(0.03, "#17151d", { at: [0, y, 0.27] }, 0);
    kit.beam([0.24, 0.82, 0], [0.62, 1.08, 0.05], 0.03, "#5a4031", 5, 0.6);
    kit.beam([-0.24, 0.82, 0], [-0.6, 0.98, 0.08], 0.03, "#5a4031", 5, 0.6);
    kit.ring(0.2, 0.055, "#c4161c", { at: [0, 0.98, 0], turn: [Math.PI / 2, 0, 0] }, 14);
    kit.box(0.1, 0.28, 0.05, "#c4161c", { at: [0.13, 0.84, 0.22], turn: [-0.15, 0, 0.1] });
  }),
);

const buildTopHat = once(() =>
  model((kit) => {
    kit.tube(0.27, 0.27, 0.04, "#17151d", { at: [0, 0, 0] }, 12);
    kit.tube(0.17, 0.18, 0.26, "#17151d", { at: [0, 0.14, 0] }, 12);
    kit.tube(0.185, 0.185, 0.05, "#c4161c", { at: [0, 0.06, 0] }, 12);
  }),
);

const PAPER = ["#c4161c", "#2f7a45", "#3b6ea5", "#d8b13a"];
/** Somebody left parcels at every third house. */
const PARCELS = NODES.filter((node) => node.house && node.house % 3 === 0).map(({ x, y }) => onGround(x + 46, y + 38));
const buildParcels = once(() =>
  model((kit) => {
    PARCELS.forEach((at, i) => {
      kit.group({ at, turn: [0, i * 0.9, 0] }, () => {
        for (const [x, size, shade] of [
          [0, 0.3, i],
          [0.32, 0.2, i + 1],
        ] as const) {
          const paper = PAPER[shade % PAPER.length]!;
          const ribbon = PAPER[(shade + 2) % PAPER.length]!;
          kit.box(size, size, size, paper, { at: [x, size / 2, 0], rough: 0.005 });
          kit.box(size * 1.04, size * 1.02, size * 0.2, ribbon, { at: [x, size / 2, 0] });
          kit.box(size * 0.2, size * 1.03, size * 1.04, ribbon, { at: [x, size / 2, 0] });
          kit.ball(size * 0.16, ribbon, { at: [x, size * 1.08, 0], size: [1.8, 0.8, 0.8] }, 0);
        }
      });
    });
  }),
);

/** Tap him and he lifts his hat. */
function Snowman() {
  const hat = useRef<Group>(null);
  const greeting = useRef(1);
  const [polite] = useState(() => () => {
    greeting.current = 0;
    sfx.play("card");
  });
  useFrame((_, delta) => {
    if (!hat.current || greeting.current >= 1) return;
    greeting.current = Math.min(1, greeting.current + delta / HATS_OFF_SECONDS);
    const lift = Math.sin(greeting.current * Math.PI);
    hat.current.position.y = 1.31 + lift * 0.34;
    hat.current.rotation.z = 0.12 + lift * 0.5;
  });
  return (
    <group
      position={SNOWMAN_AT}
      rotation={[0, 0.35, 0]}
      dispose={null}
      onClick={(event) => {
        event.stopPropagation();
        polite();
      }}
    >
      <Inked geometry={buildSnowman()} fine />
      <group ref={hat} position={[0, 1.31, 0]} rotation={[0, 0, 0.12]}>
        <Inked geometry={buildTopHat()} fine />
      </group>
    </group>
  );
}

/** Everything December brings, besides the snow on the ground. */
export const Winter = () => (
  <>
    <Snow />
    <Snowman />
    <FairyTree />
    <Sled />
    <Inked geometry={buildParcels()} fine />
  </>
);
