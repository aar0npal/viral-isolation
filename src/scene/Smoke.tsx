import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { InstancedMesh } from "three";
import { Object3D } from "three";
import { NODES, toWorld } from "../board/board";
import { bands } from "./toon";

const PUFFS = 4;
/** Every other house still has a fire going. */
const CHIMNEYS = NODES.filter((node) => node.house && node.house % 2 === 0).map(toWorld);
const puff = new Object3D();

/** Smoke from the chimneys. All puffs share one draw call. */
export function Smoke() {
  const ref = useRef<InstancedMesh>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    CHIMNEYS.forEach(([x, y, z], house) => {
      for (let i = 0; i < PUFFS; i++) {
        const t = (clock.elapsedTime * 0.16 + i / PUFFS + house * 0.13) % 1;
        puff.position.set(x + 0.32 + t * 0.7 + Math.sin(t * 6 + house) * 0.08, y + 1.55 + t * 1.7, z - 0.1);
        puff.scale.setScalar(0.06 + Math.sin(t * Math.PI) * 0.17);
        puff.updateMatrix();
        ref.current!.setMatrixAt(house * PUFFS + i, puff.matrix);
      }
    });
    ref.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, CHIMNEYS.length * PUFFS]} frustumCulled={false}>
      <icosahedronGeometry args={[1, 1]} />
      <meshToonMaterial color="#8d8794" gradientMap={bands} transparent opacity={0.75} />
    </instancedMesh>
  );
}
