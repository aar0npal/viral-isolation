import { useMemo } from "react";
import { DataTexture, LinearFilter, RedFormat, ShaderMaterial, UnsignedByteType } from "three";
import { BOARD_SIZE, toWorld } from "../../board/board";
import { once } from "../once";
import { snow, wind } from "../wind";
import { buildSeaWall, heightAt, LAKE, SEA } from "./island";

const CELLS = 200;
/** The height of the ground everywhere, from -1 to 1, so the water knows where it is shallow. */
const groundMap = once(() => {
  const data = new Uint8Array(CELLS * CELLS);
  for (let row = 0; row < CELLS; row++) {
    for (let column = 0; column < CELLS; column++) {
      const height = heightAt(((column + 0.5) / CELLS) * 1600, ((row + 0.5) / CELLS) * 1600);
      data[row * CELLS + column] = Math.max(0, Math.min(255, (height * 0.5 + 0.5) * 255));
    }
  }
  const texture = new DataTexture(data, CELLS, CELLS, RedFormat, UnsignedByteType);
  texture.minFilter = texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
});

const buildWater = once(
  () =>
    new ShaderMaterial({
      uniforms: { wind, snow, ground: { value: groundMap() } },
      transparent: true,
      depthWrite: false,
      vertexShader: /* glsl */ `
        varying vec3 at;
        void main() {
          at = (modelMatrix * vec4(position, 1.0)).xyz;
          gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 at;
        uniform float wind;
        uniform float snow;
        uniform sampler2D ground;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
        }
        void main() {
          float height = texture2D(ground, at.xz / ${BOARD_SIZE.toFixed(1)} + 0.5).r * 2.0 - 1.0;
          float depth = at.y - height;
          vec2 drift = vec2(wind * 0.16, wind * 0.07);
          float swell = noise(at.xz * vec2(0.55, 1.5) + drift * 2.0) * 0.6 + noise(at.xz * vec2(1.3, 3.4) - drift * 3.0) * 0.4;
          vec3 color = mix(vec3(0.05, 0.3, 0.34), vec3(0.012, 0.075, 0.14), smoothstep(0.1, 0.8, depth));
          color = mix(color, color * 1.7 + 0.015, step(0.6, swell));
          // The moon breaks into flakes on the crests.
          color = mix(color, vec3(0.55, 0.78, 0.8), step(0.785, swell));
          // Foam runs up the sand and back again.
          float wash = 0.1 + 0.07 * sin(wind * 0.9 + noise(at.xz * 0.5) * 6.0);
          float edge = depth + (noise(at.xz * 3.0 + drift) - 0.5) * 0.12;
          float foam = step(edge, wash) * step(0.0, depth);
          float second = step(abs(edge - wash - 0.14), 0.022) * step(0.35, noise(at.xz * 1.7 - drift));
          color = mix(color, vec3(0.78, 0.9, 0.88), max(foam, second * 0.7));
          // In winter floes drift by.
          float floe = snow * step(0.66, noise(at.xz * 0.9 + drift));
          color = mix(color, vec3(0.7, 0.82, 0.9), floe);
          gl_FragColor = vec4(color, mix(0.62, 0.93, smoothstep(0.0, 0.5, depth)) + foam * 0.3);
          #include <colorspace_fragment>
        }
      `,
    }),
);

/** The sea around the island and the lake on it. Two draw calls, and no work for the processor. */
export function Sea() {
  const water = buildWater();
  const lake = useMemo(() => toWorld({ x: LAKE.x, y: LAKE.y, z: LAKE.level }), []);
  return (
    <>
      <mesh geometry={buildSeaWall()} renderOrder={1}>
        <meshBasicMaterial color="#0c3440" transparent opacity={0.75} />
      </mesh>
      <mesh position={[0, SEA, 0]} rotation={[-Math.PI / 2, 0, 0]} material={water} renderOrder={1}>
        <planeGeometry args={[BOARD_SIZE, BOARD_SIZE]} />
      </mesh>
      <mesh
        position={lake}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[LAKE.rx / 50, LAKE.ry / 50, 1]}
        material={water}
        renderOrder={2}
      >
        <circleGeometry args={[1.12, 40]} />
      </mesh>
    </>
  );
}
