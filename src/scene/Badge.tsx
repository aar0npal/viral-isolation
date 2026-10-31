import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Group } from "three";

/** Floats over whoever takes their turn: the steps they have left, or an arrow while they still have to roll. */
export type BadgeKind = { steps: number } | "arrow";

/** `lift` makes room for a speech balloon. */
export function Badge({ kind, lift }: { kind: BadgeKind; lift: boolean }) {
  if (kind === "arrow") return <Arrow />;
  return (
    <Html position={[0, lift ? 2.7 : 1.75, 0]} center zIndexRange={[4, 0]} pointerEvents="none" aria-hidden>
      <p
        key={kind.steps}
        className="animate-count font-title bg-gate grid size-12 place-items-center rounded-full border-3 border-black text-3xl leading-none text-black tabular-nums"
      >
        {kind.steps}
      </p>
    </Html>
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
