import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Group, Mesh } from "three";
import { toWorld } from "../board/board";
import { useReducedMotion } from "../ui/useMedia";
import { model } from "./kit";
import { WATER_LEVEL } from "./terrain";
import { Inked } from "./toon";
import { once } from "./once";

/** Open water, away from the bridge and the boats. */
const SPOTS = [
  { x: 150, y: 1060 },
  { x: 230, y: 1180 },
  { x: 440, y: 1480 },
  { x: 110, y: 960 },
].map((spot) => toWorld({ ...spot, z: WATER_LEVEL }));

const EVERY = 11;
const LEAP = 1.1;

const buildFish = once(() =>
  model((kit) => {
    kit.ball(0.13, "#5fb3b0", { size: [1.9, 0.9, 0.6] });
    kit.cone(0.11, 0.18, "#3d8a88", { at: [-0.29, 0, 0], turn: [0, 0, -Math.PI / 2] }, 4);
    kit.ball(0.02, "#0b0a0f", { at: [0.17, 0.03, 0.06] }, 0);
  }),
);

/** Now and then a fish jumps, each time somewhere else. */
export function Fish() {
  const geometry = buildFish();
  const fish = useRef<Group>(null);
  const splash = useRef<Mesh>(null);
  const calm = useReducedMotion();
  useFrame(({ clock }) => {
    if (!fish.current || !splash.current) return;
    const now = clock.elapsedTime;
    const t = (now % EVERY) / LEAP;
    const [x, y, z] = SPOTS[Math.floor(now / EVERY) % SPOTS.length]!;
    fish.current.visible = t < 1 && !calm;
    fish.current.position.set(x + (t - 0.5) * 1.1, y + Math.sin(t * Math.PI) * 0.85 - 0.12, z);
    fish.current.rotation.z = Math.cos(t * Math.PI) * 1.1;
    // The ring spreads where the fish came down.
    const ripple = t - 0.9;
    splash.current.visible = ripple > 0 && ripple < 1 && !calm;
    splash.current.position.set(x + 0.5, y + 0.02, z);
    splash.current.scale.setScalar(0.3 + ripple * 1.6);
  });
  return (
    <>
      <group ref={fish} visible={false}>
        <Inked geometry={geometry} fine />
      </group>
      <mesh ref={splash} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
        <ringGeometry args={[0.34, 0.4, 18]} />
        <meshBasicMaterial color="#c9f2ee" transparent opacity={0.7} depthWrite={false} />
      </mesh>
    </>
  );
}
