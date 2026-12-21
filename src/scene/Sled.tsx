import { useFrame } from "@react-three/fiber";
import { useRef, useState } from "react";
import type { Group } from "three";
import { sfx } from "../audio/audio";
import { model } from "./kit";
import { once } from "./once";
import { onGround } from "./terrain";
import { Inked } from "./toon";

/** Down the hill behind the windmill, in board pixels. */
const [TOP, END] = [
  { x: 40, y: 318 },
  { x: 300, y: 318 },
];
const HEADING = Math.atan2(END.x - TOP.x, END.y - TOP.y);
const RIDE_SECONDS = 2.4;
/** Climbing back up takes far longer than coming down. */
const CLIMB_SECONDS = 9;
const REST_SECONDS = 16;

const buildSled = once(() =>
  model((kit) => {
    for (const x of [-0.13, 0.13]) {
      kit.beam([x, 0.03, -0.32], [x, 0.03, 0.3], 0.022, "#8f2f2a", 5);
      kit.beam([x, 0.03, 0.3], [x, 0.17, 0.42], 0.022, "#8f2f2a", 5);
      for (const z of [-0.2, 0.15]) kit.box(0.03, 0.1, 0.03, "#5a4031", { at: [x, 0.08, z] });
    }
    for (const x of [-0.1, 0, 0.1]) kit.box(0.085, 0.03, 0.6, "#b98a55", { at: [x, 0.14, 0] });
    kit.beam([-0.13, 0.17, 0.42], [0.13, 0.17, 0.42], 0.018, "#5a4031", 5);
  }),
);

const buildChild = once(() =>
  model((kit) => {
    kit.ball(0.15, "#d8573a", { at: [0, 0.3, 0], size: [1, 1.15, 0.95], rough: 0.01 });
    for (const x of [-0.07, 0.07]) kit.tube(0.045, 0.04, 0.24, "#2f4a6b", { at: [x, 0.19, 0.13], turn: [1.35, 0, 0] });
    for (const x of [-0.14, 0.14]) {
      kit.beam([x, 0.36, 0.02], [x * 0.9, 0.27, 0.2], 0.04, "#d8573a", 5);
      kit.ball(0.045, "#f4efe6", { at: [x * 0.9, 0.26, 0.22] }, 0);
    }
    kit.ball(0.135, "#e8b795", { at: [0, 0.54, 0] });
    kit.ball(0.145, "#3f7f5c", { at: [0, 0.6, -0.015], size: [1, 0.75, 1] });
    kit.ball(0.05, "#f4efe6", { at: [0, 0.73, -0.02] }, 0);
    kit.ring(0.1, 0.035, "#f4efe6", { at: [0, 0.43, 0], turn: [Math.PI / 2, 0, 0] }, 10);
    for (const x of [-0.05, 0.05]) kit.ball(0.018, "#17151d", { at: [x, 0.55, 0.125] }, 0);
  }),
);

type Mood = { kind: "rest" | "ride" | "climb"; t: number };
const SECONDS = { rest: REST_SECONDS, ride: RIDE_SECONDS, climb: CLIMB_SECONDS };
const NEXT = { rest: "ride", ride: "climb", climb: "rest" } as const;

/** A child with a sled. It slides down, trudges back up and does it again. Tap it for another ride. */
export function Sled() {
  const group = useRef<Group>(null);
  const child = useRef<Group>(null);
  const mood = useRef<Mood>({ kind: "rest", t: 0.5 });
  const [go] = useState(() => () => {
    sfx.play("whee");
    if (mood.current.kind === "rest") mood.current = { kind: "ride", t: 0 };
  });
  useFrame((_, delta) => {
    if (!group.current || !child.current) return;
    const now = mood.current;
    now.t += delta / SECONDS[now.kind];
    if (now.t >= 1) mood.current = { kind: NEXT[now.kind], t: 0 };
    const { kind, t } = mood.current;
    // Slow at first, then ever faster, like any sled.
    const down = kind === "rest" ? 0 : kind === "ride" ? t * t * (1.6 - 0.6 * t) : 1 - t;
    const place = (along: number) => onGround(TOP.x + (END.x - TOP.x) * along, TOP.y + (END.y - TOP.y) * along);
    const [x, y, z] = place(down);
    const [farX, ahead, farZ] = place(Math.min(1, down + 0.06));
    const [nearX, behind, nearZ] = place(Math.max(0, down - 0.06));
    group.current.position.set(x, y, z);
    group.current.rotation.set(Math.atan2(behind - ahead, Math.hypot(farX - nearX, farZ - nearZ)), HEADING, 0, "YXZ");
    // On the way back the child walks ahead and pulls.
    const walking = kind === "climb";
    child.current.position.set(0, walking ? -0.05 + Math.abs(Math.sin(t * 60)) * 0.05 : 0.02, walking ? -0.62 : -0.06);
    child.current.rotation.set(
      kind === "ride" ? -0.22 : walking ? 0.12 : 0,
      walking ? Math.PI : 0,
      walking ? Math.sin(t * 60) * 0.08 : 0,
    );
  });
  return (
    <group
      ref={group}
      dispose={null}
      onClick={(event) => {
        event.stopPropagation();
        go();
      }}
    >
      <Inked geometry={buildSled()} fine />
      <group ref={child}>
        <Inked geometry={buildChild()} fine />
      </group>
    </group>
  );
}
