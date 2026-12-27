import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { InstancedMesh, MeshBasicMaterial } from "three";
import { AdditiveBlending, CanvasTexture, MathUtils, Matrix4 } from "three";
import { NODES } from "../board/board";
import type { Triple } from "./kit";
import { lampBy } from "./layout";
import { once } from "./once";

const POOL = 1.5;
/** The lamps of the village: one by every house. */
const LAMPS: readonly Triple[] = NODES.filter((node) => node.kind === "house").map(lampBy);

/** A soft round light, for anything that shines on the ground. */
export const glowTexture = once(() => {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const pen = canvas.getContext("2d")!;
  const glow = pen.createRadialGradient(32, 32, 0, 32, 32, 32);
  // Two flat steps, like the cel shading everywhere else.
  glow.addColorStop(0, "#ffb648");
  glow.addColorStop(0.45, "#ffb648");
  glow.addColorStop(0.5, "#8a5316");
  glow.addColorStop(0.95, "#8a5316");
  glow.addColorStop(1, "#000");
  pen.fillStyle = glow;
  pen.fillRect(0, 0, 64, 64);
  return new CanvasTexture(canvas);
});

/** Lantern light on the ground. It grows with the night, and one draw call covers the board. */
export function Lanterns({ night, lamps = LAMPS }: { night: number; lamps?: readonly Triple[] }) {
  const material = useRef<MeshBasicMaterial>(null);
  const map = glowTexture();
  useFrame(({ clock }, delta) => {
    if (!material.current) return;
    const flicker = Math.sin(clock.elapsedTime * 7) * 0.02 + Math.sin(clock.elapsedTime * 2.3) * 0.03;
    const wanted = 0.12 + MathUtils.clamp(night, 0, 1) * 0.4 + flicker;
    material.current.opacity = MathUtils.damp(material.current.opacity, wanted, 4, delta);
  });
  return (
    <instancedMesh
      args={[undefined, undefined, lamps.length]}
      frustumCulled={false}
      onUpdate={(mesh: InstancedMesh) => {
        // They hang a little to the right of the post.
        lamps.forEach(([x, y, z], i) =>
          mesh.setMatrixAt(i, new Matrix4().makeRotationX(-Math.PI / 2).setPosition(x + 0.2, y + 0.07, z + 0.1)),
        );
        mesh.instanceMatrix.needsUpdate = true;
      }}
    >
      <circleGeometry args={[POOL, 20]} />
      <meshBasicMaterial
        ref={material}
        map={map}
        blending={AdditiveBlending}
        transparent
        opacity={0.12}
        depthWrite={false}
      />
    </instancedMesh>
  );
}
