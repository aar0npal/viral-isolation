import { useMemo } from "react";
import {
  DoubleSide,
  Float32BufferAttribute,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  ShaderMaterial,
} from "three";
import { BOARD_SIZE } from "../board/board";
import { wind } from "./wind";

const COUNT = 90;

/** One folded leaf, copied for every seed. */
function buildLeaves() {
  const geometry = new InstancedBufferGeometry();
  geometry.setAttribute(
    "position",
    new Float32BufferAttribute([0, 0, -0.14, 0.07, 0.03, 0, 0, 0, 0.14, -0.07, 0.03, 0], 3),
  );
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  // Fixed steps through the unit square spread better than chance does.
  const seeds = Array.from({ length: COUNT }, (_, i) =>
    [0.7548, 0.5698, 0.3247, 0.8191].map((step) => (i * step + 0.5) % 1),
  );
  geometry.setAttribute("seed", new InstancedBufferAttribute(new Float32Array(seeds.flat()), 4));
  geometry.instanceCount = COUNT;
  return geometry;
}

/** Leaves blow over the village and sink to the ground. All of it happens on the graphics card. */
const material = new ShaderMaterial({
  uniforms: { wind },
  side: DoubleSide,
  vertexShader: /* glsl */ `
    attribute vec4 seed;
    uniform float wind;
    varying vec3 tint;
    varying float shade;
    mat2 spin(float a) { return mat2(cos(a), sin(a), -sin(a), cos(a)); }
    void main() {
      const float SIZE = ${BOARD_SIZE.toFixed(1)};
      float life = fract(wind * (0.035 + seed.z * 0.03) + seed.w);
      float turn = wind * (1.2 + seed.y * 2.0) + seed.x * 40.0;
      vec3 p = position * (0.8 + seed.z * 0.8) * smoothstep(0.0, 0.06, life) * smoothstep(1.0, 0.94, life);
      p.yz = spin(turn) * p.yz;
      p.xz = spin(turn * 0.6) * p.xz;
      shade = 0.7 + 0.3 * sin(turn);
      p.x += mod(seed.x * SIZE + wind * 0.9 + sin(wind * 0.31) * 2.0 + life * 5.0, SIZE) - SIZE * 0.5;
      p.z += (seed.y - 0.5) * SIZE + sin(turn * 0.45) * 0.7;
      p.y += 0.35 + (1.0 - life) * (2.5 + seed.z * 2.0) + sin(turn * 0.9) * 0.18;
      tint = mix(vec3(0.42, 0.16, 0.03), vec3(0.55, 0.36, 0.06), seed.z);
      tint = seed.w > 0.72 ? vec3(0.08, 0.2, 0.09) : tint;
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    varying vec3 tint;
    varying float shade;
    void main() {
      gl_FragColor = vec4(tint * shade, 1.0);
      #include <colorspace_fragment>
    }
  `,
});

export function Leaves() {
  const geometry = useMemo(() => buildLeaves(), []);
  return <mesh geometry={geometry} material={material} frustumCulled={false} />;
}
