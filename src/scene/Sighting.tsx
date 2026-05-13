import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Mesh } from "three";
import type { NodeId } from "../board/board";
import { getNode, toWorld } from "../board/board";

/** Marks where the Viral slipped into the dark. It may be anywhere by now. */
export function Sighting({ node }: { node: NodeId }) {
  const ring = useRef<Mesh>(null);
  useFrame(({ clock }) => {
    if (!ring.current) return;
    const t = (clock.elapsedTime * 0.5) % 1;
    ring.current.scale.setScalar(0.7 + t * 1.6);
    const material = ring.current.material;
    if (!Array.isArray(material)) material.opacity = (1 - t) * 0.8;
  });
  const [x, y, z] = toWorld(getNode(node));
  return (
    <group position={[x, y + 0.12, z]}>
      <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.55, 0.68, 24]} />
        <meshBasicMaterial color="#6fe04f" transparent depthWrite={false} />
      </mesh>
      <Html position={[0, 0.7, 0]} center zIndexRange={[4, 0]} pointerEvents="none">
        <p className="bg-virus rounded-sm border-2 border-black px-1.5 text-base leading-tight font-bold whitespace-nowrap text-black">
          Last seen here
        </p>
      </Html>
    </group>
  );
}
