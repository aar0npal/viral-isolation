import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { MeshBasicMaterial } from "three";
import { AdditiveBlending } from "three";
import { glowTexture } from "./Lanterns";

/** The light a survivor carries through the dark. */
export function Torch({ night }: { night: number }) {
  const material = useRef<MeshBasicMaterial>(null);
  useFrame(({ clock }) => {
    if (material.current) material.current.opacity = night * (0.3 + Math.sin(clock.elapsedTime * 8) * 0.03);
  });
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
      <circleGeometry args={[1.5, 24]} />
      <meshBasicMaterial
        ref={material}
        map={glowTexture()}
        blending={AdditiveBlending}
        transparent
        depthWrite={false}
      />
    </mesh>
  );
}
