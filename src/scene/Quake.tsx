import { useFrame } from "@react-three/fiber";
import type { ReactNode } from "react";
import { useRef, useState } from "react";
import type { Group } from "three";
import { NODES, toWorld } from "../board/board";
import type { GameState } from "../engine";
import { useReducedMotion } from "../ui/useMedia";
import { Dust } from "./Dust";

const SECONDS = 1.3;
const HOMES = NODES.filter((node) => node.kind === "house").map((node) => ({ id: node.id, at: toWorld(node) }));

/** Rocks everything inside when the earth shakes, and raises dust around every house. */
export function Quake({ state, children }: { state: GameState; children: ReactNode }) {
  const [since] = useState(() => state.log.at(-1)?.id ?? 0);
  const quake = state.log.findLast((entry) => entry.type === "event" && entry.event === "earthquake");
  const id = quake && quake.id > since ? quake.id : 0;
  const ground = useRef<Group>(null);
  const shaken = useRef({ id: 0, left: 0 });
  const calm = useReducedMotion();
  useFrame(({ clock }, delta) => {
    const now = shaken.current;
    if (id !== now.id) shaken.current = { id, left: calm ? 0 : 1 };
    if (!ground.current || now.left <= 0) return;
    now.left = Math.max(0, now.left - delta / SECONDS);
    const time = clock.elapsedTime * 34;
    const power = now.left ** 1.5;
    ground.current.rotation.set(Math.sin(time) * 0.005 * power, 0, Math.sin(time * 0.83) * 0.005 * power);
    ground.current.position.y = Math.sin(time * 1.4) * 0.05 * power;
  });
  return (
    <>
      <group ref={ground}>{children}</group>
      {id > 0 &&
        HOMES.map((home, i) => <Dust key={`${home.id}-${id}`} at={home.at} delay={(i % 5) * 0.09} size={1.2} />)}
    </>
  );
}
