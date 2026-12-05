import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import type { Group } from "three";
import { MathUtils } from "three";
import type { NodeId } from "../board/board";
import { getNode, toWorld } from "../board/board";
import { model } from "./kit";
import { once } from "./once";
import { onGround } from "./terrain";
import { Inked } from "./toon";

const AT = onGround(530, 1432);
const NECK = 1.32;

const buildBody = once(() =>
  model((kit) => {
    kit.beam([0, 0, 0], [0, NECK, 0], 0.045, "#5a4031", 5);
    kit.beam([-0.62, 1.12, 0], [0.62, 1.02, 0], 0.04, "#5a4031", 5);
    kit.box(0.46, 0.56, 0.2, "#7b3b34", { at: [0, 0.88, 0], rough: 0.03 });
    kit.box(0.24, 0.17, 0.16, "#7b3b34", { at: [-0.36, 1.1, 0], turn: [0, 0, 0.08], rough: 0.02 });
    kit.box(0.24, 0.17, 0.16, "#7b3b34", { at: [0.36, 1.04, 0], turn: [0, 0, -0.08], rough: 0.02 });
    kit.box(0.14, 0.14, 0.02, "#c9a13b", { at: [0.1, 0.76, 0.11], turn: [0, 0, 0.2] });
    for (const x of [-0.6, 0.6]) kit.cone(0.09, 0.18, "#c9a13b", { at: [x, 1.05, 0], turn: [0, 0, x * 2.4] }, 5);
    kit.cone(0.2, 0.26, "#c9a13b", { at: [0, 0.58, 0] }, 7);
  }),
);

const buildHead = once(() =>
  model((kit) => {
    kit.ball(0.21, "#cbb58a", { at: [0, 0.16, 0], size: [0.95, 1.05, 0.95], rough: 0.015 });
    for (const x of [-0.08, 0.08]) kit.ball(0.04, "#ffb347", { at: [x, 0.2, 0.175] }, 0);
    for (const x of [-0.09, -0.03, 0.03, 0.09]) kit.box(0.015, 0.06, 0.02, "#17151d", { at: [x, 0.07, 0.185] });
    kit.box(0.24, 0.015, 0.02, "#17151d", { at: [0, 0.07, 0.185] });
    kit.tube(0.34, 0.36, 0.04, "#4b3a2c", { at: [0, 0.33, 0], turn: [0.06, 0, 0.05], rough: 0.015 }, 10);
    kit.cone(0.2, 0.34, "#4b3a2c", { at: [0.02, 0.5, -0.02], turn: [-0.15, 0, -0.12], rough: 0.015 }, 7);
  }),
);

/** Its head follows whoever has the turn. Nobody remembers putting it there. */
export function Scarecrow({ watches }: { watches: NodeId }) {
  const head = useRef<Group>(null);
  const turn = useMemo(() => {
    const [x, , z] = toWorld(getNode(watches));
    return Math.atan2(x - AT[0], z - AT[2]);
  }, [watches]);
  useFrame((_, delta) => {
    if (!head.current) return;
    // The short way round, slowly enough that you wonder whether it moved.
    const now = head.current.rotation.y;
    const way = MathUtils.euclideanModulo(turn - now + Math.PI, Math.PI * 2) - Math.PI;
    head.current.rotation.y = MathUtils.damp(now, now + way, 1.1, delta);
  });
  return (
    <group position={AT} dispose={null}>
      <Inked geometry={buildBody()} fine />
      <group ref={head} position={[0, NECK, 0]}>
        <Inked geometry={buildHead()} fine />
      </group>
    </group>
  );
}
