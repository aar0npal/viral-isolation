import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { InstancedMesh } from "three";
import { Object3D } from "three";
import { bands } from "./toon";

const PUFFS = 11;
const HERE = [0, 0, 0] as const;
const puff = new Object3D();

interface DustProps {
  at?: readonly [number, number, number];
  /** Seconds before it rises. */
  delay?: number;
  size?: number;
}

/** A ring of dust that rises once and settles. */
export function Dust({ at, delay = 0, size = 1 }: DustProps) {
  const ref = useRef<InstancedMesh>(null);
  const age = useRef(-delay);
  useFrame((_, delta) => {
    if (!ref.current || age.current >= 1) return;
    age.current += Math.min(delta, 0.05) * 1.25;
    const t = age.current;
    ref.current.visible = t > 0 && t < 1;
    if (!ref.current.visible) return;
    const out = 1 - (1 - t) ** 3;
    for (let i = 0; i < PUFFS; i++) {
      const angle = (i / PUFFS) * Math.PI * 2 + (i % 3) * 0.2;
      const reach = size * (0.35 + out * (0.9 + (i % 4) * 0.16));
      puff.position.set(Math.cos(angle) * reach, 0.12 + out * 0.35 * size, Math.sin(angle) * reach);
      puff.scale.setScalar(size * (0.14 + (i % 3) * 0.05) * Math.sin(Math.min(1, t * 1.15 + 0.08) * Math.PI));
      puff.updateMatrix();
      ref.current.setMatrixAt(i, puff.matrix);
    }
    ref.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh
      ref={ref}
      args={[undefined, undefined, PUFFS]}
      position={at ?? HERE}
      frustumCulled={false}
      visible={false}
    >
      <icosahedronGeometry args={[1, 1]} />
      <meshToonMaterial color="#a08a76" gradientMap={bands} transparent opacity={0.8} />
    </instancedMesh>
  );
}
