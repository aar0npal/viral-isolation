import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Mesh, MeshBasicMaterial } from "three";
import { AdditiveBlending, PlaneGeometry, ShaderMaterial } from "three";
import { CAMPFIRE } from "./layout";
import { glowTexture } from "./Lanterns";
import { once } from "./once";
import { wind } from "./wind";

const buildFlame = once(() => new PlaneGeometry(0.95, 1.25).translate(0, 0.6, 0));

/** Three flat colours of fire that climb and tear, drawn in one go. It always faces the camera, but stands upright. */
const fire = new ShaderMaterial({
  uniforms: { wind },
  transparent: true,
  depthWrite: false,
  vertexShader: /* glsl */ `
    varying vec2 at;
    void main() {
      at = vec2(uv.x - 0.5, uv.y);
      vec4 rise = modelViewMatrix * vec4(0.0, position.y, 0.0, 1.0);
      gl_Position = projectionMatrix * (rise + vec4(position.x * length(modelMatrix[0].xyz), 0.0, 0.0, 0.0));
    }
  `,
  fragmentShader: /* glsl */ `
    varying vec2 at;
    uniform float wind;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
    }
    void main() {
      float t = wind * 2.6;
      float lick = noise(vec2(at.x * 6.0, at.y * 3.5 - t)) * 0.6 + noise(vec2(at.x * 13.0, at.y * 8.0 - t * 1.7)) * 0.4;
      float body = 1.0 - abs(at.x + sin(at.y * 5.0 - t) * 0.06 * at.y) * (2.6 + at.y * 2.6) - at.y * 0.95;
      float heat = body + (lick - 0.45) * (0.35 + at.y * 0.9);
      if (heat < 0.08) discard;
      vec3 color = heat > 0.55 ? vec3(1.0, 0.86, 0.4) : heat > 0.3 ? vec3(1.0, 0.4, 0.05) : vec3(0.62, 0.07, 0.02);
      gl_FragColor = vec4(color, 1.0);
      #include <colorspace_fragment>
    }
  `,
});

/** The only warm place in the village. */
export function Campfire() {
  const pool = useRef<Mesh>(null);
  useFrame(({ clock }) => {
    if (!pool.current) return;
    const t = clock.elapsedTime;
    const flicker = Math.sin(t * 11) * 0.06 + Math.sin(t * 6.3) * 0.08;
    pool.current.scale.setScalar(1 + flicker * 0.3);
    (pool.current.material as MeshBasicMaterial).opacity = 0.5 + flicker;
  });
  return (
    <group position={CAMPFIRE}>
      <mesh geometry={buildFlame()} material={fire} position={[0, 0.12, 0]} renderOrder={2} />
      <mesh ref={pool} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]}>
        <circleGeometry args={[2.3, 24]} />
        <meshBasicMaterial map={glowTexture()} blending={AdditiveBlending} transparent depthWrite={false} />
      </mesh>
    </group>
  );
}
