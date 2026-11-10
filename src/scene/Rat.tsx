import { useFrame } from "@react-three/fiber";
import { useRef, useState } from "react";
import type { Group } from "three";
import { getNode, toWorld } from "../board/board";
import type { GameState } from "../engine";
import { model } from "./kit";
import { Inked } from "./toon";
import { once } from "./once";

const FUR = "#8b8088";
const SECONDS = 1.5;

const buildRat = once(() =>
  model((kit) => {
    kit.ball(0.15, FUR, { at: [0, 0.14, 0], size: [0.8, 0.75, 1.5], rough: 0.01 });
    kit.cone(0.09, 0.2, FUR, { at: [0, 0.15, 0.27], turn: [Math.PI / 2, 0, 0] }, 6);
    kit.ball(0.025, "#e58a9a", { at: [0, 0.15, 0.38] }, 0);
    for (const x of [-0.08, 0.08]) {
      kit.ball(0.05, "#e58a9a", { at: [x, 0.25, 0.16], size: [1, 1, 0.4] }, 0);
      kit.ball(0.018, "#0b0a0f", { at: [x * 0.7, 0.19, 0.3] }, 0);
    }
    kit.beam([0, 0.1, -0.2], [0.06, 0.08, -0.6], 0.022, "#e58a9a", 5, 0.4);
  }),
);

/** Runs a loop around the Viral and ends up in its pocket. */
function Runner({ at }: { at: readonly [number, number, number] }) {
  const geometry = buildRat();
  const ref = useRef<Group>(null);
  const age = useRef(0);
  useFrame((_, delta) => {
    if (!ref.current || age.current >= 1) return;
    age.current = Math.min(1, age.current + delta / SECONDS);
    const t = age.current;
    ref.current.visible = t < 1;
    const reach = 3.4 * (1 - t) + 0.2;
    const angle = 0.6 + t * 5;
    ref.current.position.set(Math.cos(angle) * reach, Math.abs(Math.sin(t * 40)) * 0.07, Math.sin(angle) * reach);
    // The nose points along the spiral.
    ref.current.rotation.y = -angle - 0.5;
    ref.current.scale.setScalar(Math.min(1.5, (1 - t) * 9));
  });
  return (
    <group position={at}>
      <group ref={ref} visible={false}>
        <Inked geometry={geometry} fine />
      </group>
    </group>
  );
}

/** Shows the rat of every rat event that happens while somebody watches. */
export function Rats({ state }: { state: GameState }) {
  const [since] = useState(() => state.log.at(-1)?.id ?? 0);
  const event = state.log.findLast((entry) => entry.type === "event" && entry.event === "rat");
  if (!event || event.id <= since || !("player" in event)) return null;
  return <Runner key={event.id} at={toWorld(getNode(state.players[event.player]!.pos))} />;
}
