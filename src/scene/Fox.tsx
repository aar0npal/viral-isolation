import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Group } from "three";
import { sfx } from "../audio/audio";
import { model } from "./kit";
import { once } from "./once";
import { onGround } from "./terrain";
import { Inked } from "./toon";

const COAT = "#c8622a";

const buildFox = once(() =>
  model((kit) => {
    kit.ball(0.16, COAT, { at: [0, 0.27, 0], size: [0.75, 0.8, 1.7], rough: 0.01 });
    for (const x of [-0.07, 0.07])
      for (const z of [-0.17, 0.17]) kit.tube(0.03, 0.022, 0.2, "#2d2327", { at: [x, 0.1, z] }, 5);
    kit.ball(0.12, COAT, { at: [0, 0.4, 0.3], size: [1, 0.9, 1.1] });
    kit.cone(0.065, 0.17, "#efe6d8", { at: [0, 0.37, 0.44], turn: [Math.PI / 2, 0, 0] }, 5);
    kit.ball(0.022, "#17151d", { at: [0, 0.37, 0.53] }, 0);
    for (const x of [-0.07, 0.07]) {
      kit.cone(0.045, 0.13, "#2d2327", { at: [x, 0.53, 0.27] }, 4);
      kit.ball(0.02, "#ffe27a", { at: [x * 0.8, 0.43, 0.39] }, 0);
    }
    kit.beam([0, 0.3, -0.22], [0, 0.34, -0.5], 0.085, COAT, 6, 0.8);
    kit.ball(0.075, "#efe6d8", { at: [0, 0.35, -0.55], size: [0.9, 0.9, 1.4] });
  }),
);

/** Runs between hiding places, in board pixels, that cross no path. */
const RUNS = [
  [1055, 1305, 1355, 1305],
  [1355, 1480, 1055, 1480],
  [1355, 30, 1555, 30],
  [1080, 205, 1005, 380],
] as const;
const RUN_SECONDS = 2.6;
/** It thinks for this long, and up to twice as long, before the next run. */
const HIDE_SECONDS = 14;

/** A fox that crosses the village at night, when it believes nobody looks. */
export function Fox() {
  const group = useRef<Group>(null);
  const trip = useRef({ leg: 0, t: 0, wait: HIDE_SECONDS / 2 });
  useFrame((_, delta) => {
    const fox = group.current;
    if (!fox) return;
    const now = trip.current;
    fox.visible = now.wait <= 0;
    if (now.wait > 0) {
      now.wait -= delta;
      return;
    }
    now.t += delta / RUN_SECONDS;
    if (now.t >= 1) {
      trip.current = { leg: (now.leg + 1) % RUNS.length, t: 0, wait: HIDE_SECONDS * (1 + Math.random()) };
      return;
    }
    const [ax, ay, bx, by] = RUNS[now.leg]!;
    const [x, y, z] = onGround(ax + (bx - ax) * now.t, ay + (by - ay) * now.t);
    fox.position.set(x, y + Math.abs(Math.sin(now.t * Math.PI * 9)) * 0.12, z);
    fox.rotation.set(Math.sin(now.t * Math.PI * 18) * 0.12, Math.atan2(bx - ax, by - ay), 0);
    // It grows out of the dark at one end and melts into it at the other.
    fox.scale.setScalar(1.15 * Math.min(1, now.t * 8, (1 - now.t) * 8));
  });
  return (
    <group
      ref={group}
      visible={false}
      dispose={null}
      onClick={(event) => {
        event.stopPropagation();
        sfx.play("squeak");
      }}
    >
      <Inked geometry={buildFox()} fine />
    </group>
  );
}
