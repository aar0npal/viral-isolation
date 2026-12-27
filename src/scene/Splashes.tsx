import { InstancedBufferAttribute, InstancedBufferGeometry, RingGeometry, ShaderMaterial } from "three";
import { useMemo } from "react";
import type { Triple } from "./kit";
import { wind } from "./wind";

const COUNT = 220;

type Ground = (x: number, y: number, lift: number) => Triple;
const buildRings = (ground: Ground) => {
  const ring = new RingGeometry(0.78, 1, 12);
  const geometry = new InstancedBufferGeometry();
  geometry.index = ring.index;
  geometry.setAttribute("position", ring.getAttribute("position"));
  const spots = Array.from({ length: COUNT }, (_, i) => {
    const [x, y, z] = ground(((i * 0.7548) % 1) * 1600, ((i * 0.5698) % 1) * 1600, 0.1);
    return [x, y, z, (i * 0.381) % 1];
  });
  geometry.setAttribute("spot", new InstancedBufferAttribute(new Float32Array(spots.flat()), 4));
  geometry.instanceCount = COUNT;
  return geometry;
};

/** Rings where the drops land. */
const material = new ShaderMaterial({
  uniforms: { wind },
  transparent: true,
  depthWrite: false,
  vertexShader: /* glsl */ `
    attribute vec4 spot;
    uniform float wind;
    varying float fade;
    void main() {
      float t = fract(wind * 1.5 + spot.w * 7.0);
      fade = 1.0 - t;
      float hop = floor(wind * 1.5 + spot.w * 7.0);
      vec2 shift = vec2(sin(hop * 12.9 + spot.w * 50.0), cos(hop * 7.7 + spot.w * 90.0)) * 0.35;
      vec3 p = spot.xyz + vec3(position.x, 0.0, position.y) * (0.04 + t * 0.2) + vec3(shift.x, 0.0, shift.y);
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    varying float fade;
    void main() {
      gl_FragColor = vec4(0.55, 0.75, 0.8, fade * 0.75);
    }
  `,
  side: 2,
});

export function Splashes({ ground }: { ground: Ground }) {
  const geometry = useMemo(() => buildRings(ground), [ground]);
  return <mesh geometry={geometry} material={material} frustumCulled={false} />;
}
