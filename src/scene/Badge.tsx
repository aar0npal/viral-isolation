import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Group, Sprite } from "three";
import { MathUtils, Vector2 } from "three";
import { coin, thinking } from "./signs";

const SIZE = 0.95;
const CENTRE = new Vector2(1.15, 0.2);

/** Floats over whoever takes their turn: the steps they have left, an arrow while you still have to roll, or dots while somebody else thinks. */
export type BadgeKind = { steps: number } | "arrow" | "dots";

/** `lift` makes room for a speech balloon. */
export function Badge({ kind, lift }: { kind: BadgeKind; lift: boolean }) {
  if (kind === "arrow") return <Arrow />;
  // Nobody thinks and talks at once.
  if (kind === "dots") return lift ? null : <Dots />;
  return <Coin steps={kind.steps} lift={lift} />;
}

/** Pops every time the number changes. */
function Coin({ steps, lift }: { steps: number; lift: boolean }) {
  const ref = useRef<Sprite>(null);
  const shown = useRef({ steps, size: SIZE });
  useFrame((_, delta) => {
    const state = shown.current;
    state.size = state.steps === steps ? MathUtils.damp(state.size, SIZE, 12, delta) : SIZE * 1.7;
    state.steps = steps;
    ref.current?.scale.setScalar(state.size);
  });
  return (
    // Up and to the left, so it never covers the key of the node behind.
    <sprite ref={ref} position={[0, lift ? 2.5 : 1.5, 0]} center={CENTRE} renderOrder={3} raycast={() => null}>
      <spriteMaterial map={coin(steps)} depthTest={false} />
    </sprite>
  );
}

const DOTS_A_SECOND = 4;

function Dots() {
  const ref = useRef<Sprite>(null);
  useFrame(({ clock }) => {
    if (ref.current?.material.map)
      ref.current.material.map.offset.x = (Math.floor(clock.elapsedTime * DOTS_A_SECOND) % 4) / 4;
  });
  return (
    <sprite ref={ref} position={[0, 2.05, 0]} scale={1.15} renderOrder={3} raycast={() => null}>
      <spriteMaterial map={thinking()} depthTest={false} />
    </sprite>
  );
}

function Arrow() {
  const ref = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    ref.current.position.y = 1.95 + Math.abs(Math.sin(clock.elapsedTime * 3.4)) * 0.28;
    ref.current.rotation.y = clock.elapsedTime * 1.8;
  });
  return (
    <group ref={ref}>
      <mesh rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.3, 0.5, 4]} />
        <meshBasicMaterial color="#ffe27a" />
      </mesh>
      <mesh rotation={[Math.PI, 0, 0]} scale={1.25}>
        <coneGeometry args={[0.3, 0.5, 4]} />
        <meshBasicMaterial color="#050407" side={1} />
      </mesh>
    </group>
  );
}
