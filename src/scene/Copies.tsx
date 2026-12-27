import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { BufferGeometry, InstancedMesh } from "three";
import { Object3D } from "three";
import { fineInk, toon } from "./toon";

interface CopiesProps {
  geometry: BufferGeometry;
  count: number;
  /** Puts copy `i` where it belongs, `time` seconds into the game. */
  place: (copy: Object3D, i: number, time: number) => void;
}

const copy = new Object3D();

/** Many moving copies of one inked model, for two draw calls. */
export function Copies({ geometry, count, place }: CopiesProps) {
  const body = useRef<InstancedMesh>(null);
  const line = useRef<InstancedMesh>(null);
  useFrame(({ clock }) => {
    if (!body.current || !line.current) return;
    for (let i = 0; i < count; i++) {
      place(copy, i, clock.elapsedTime);
      copy.updateMatrix();
      body.current.setMatrixAt(i, copy.matrix);
      line.current.setMatrixAt(i, copy.matrix);
    }
    body.current.instanceMatrix.needsUpdate = true;
    line.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <>
      <instancedMesh ref={body} args={[geometry, toon, count]} castShadow receiveShadow frustumCulled={false} />
      <instancedMesh ref={line} args={[geometry, fineInk, count]} frustumCulled={false} />
    </>
  );
}
