import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Group } from "three";
import { LatheGeometry, MeshBasicMaterial, Vector2 } from "three";
import { useReducedMotion } from "../ui/useMedia";
import { once } from "./once";
import { wind } from "./wind";

/** A bell with a round top, open at the bottom. */
const buildSheet = once(() => {
  const outline = Array.from({ length: 14 }, (_, i) => {
    const t = i / 13;
    return new Vector2(t < 0.45 ? Math.sin((t / 0.45) * (Math.PI / 2)) * 0.3 : 0.3 + (t - 0.45) * 0.16, 1 - t);
  });
  return new LatheGeometry(outline, 20);
});

/** The hem flutters, and the whole sheet fades towards the ground. */
const sheet = new MeshBasicMaterial({ color: "#cfe3ff", transparent: true, depthWrite: false, side: 2 });
sheet.onBeforeCompile = (shader) => {
  shader.uniforms.wind = wind;
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", "#include <common>\nuniform float wind;\nvarying float high;")
    .replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
       high = position.y;
       float loose = 1.0 - smoothstep(0.0, 0.6, position.y);
       float angle = atan(position.z, position.x);
       transformed.xz *= 1.0 + loose * 0.16 * sin(angle * 5.0 + wind * 3.0);
       transformed.y += loose * 0.05 * sin(angle * 5.0 + wind * 3.0);`,
    );
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <common>", "#include <common>\nvarying float high;")
    .replace(
      "#include <opaque_fragment>",
      "diffuseColor.a = 0.08 + smoothstep(0.0, 0.9, high) * 0.5;\n#include <opaque_fragment>",
    );
};

/** Whoever fell stays to watch, a little above their grave. */
export function Ghost({ seed }: { seed: number }) {
  const ref = useRef<Group>(null);
  const calm = useReducedMotion();
  useFrame(({ clock }) => {
    if (!ref.current || calm) return;
    const t = clock.elapsedTime * 0.8 + seed * 2.1;
    ref.current.position.set(Math.sin(t * 0.7) * 0.28, 1.05 + Math.sin(t * 1.6) * 0.12, Math.cos(t * 0.7) * 0.12);
    ref.current.rotation.set(0, Math.sin(t * 0.5) * 0.6, Math.sin(t) * 0.08);
  });
  return (
    <group ref={ref} position={[0, 1.05, 0]} dispose={null}>
      <mesh geometry={buildSheet()} material={sheet} renderOrder={2} />
      {[-0.1, 0.1].map((x) => (
        <mesh key={x} position={[x, 0.72, 0.27]} scale={[0.045, 0.075, 0.03]} renderOrder={3}>
          <sphereGeometry args={[1, 8, 6]} />
          <meshBasicMaterial color="#17151d" />
        </mesh>
      ))}
    </group>
  );
}
