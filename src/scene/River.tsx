import { BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, ShaderMaterial, Vector3 } from "three";
import { BOARD_SIZE, toWorld } from "../board/board";
import { RIVER, WATER_LEVEL } from "./terrain";
import { snow, wind } from "./wind";
import { once } from "./once";

const PIECES = 48;
/** A little wider than the bed. The banks cut the water off where they rise out of it. */
const HALF_WIDTH = 1.5;

/** A ribbon along the river. `uv` holds the way across and the distance downstream. */
const buildWater = once(() => {
  const course = new CatmullRomCurve3(RIVER.map(([x, y]) => new Vector3(...toWorld({ x, y, z: WATER_LEVEL }))));
  const length = course.getLength();
  const [points, uvs, faces]: number[][] = [[], [], []];
  for (let i = 0; i <= PIECES; i++) {
    const at = course.getPointAt(i / PIECES);
    const way = course.getTangentAt(i / PIECES);
    for (const side of [-1, 1]) {
      points!.push(at.x - way.z * side * HALF_WIDTH, at.y, at.z + way.x * side * HALF_WIDTH);
      uvs!.push(side, (i / PIECES) * length);
    }
    if (i > 0) faces!.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(points!, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uvs!, 2));
  geometry.setIndex(faces!);
  return geometry;
});

/** Streaks of light that run with the stream and bend around each other. The middle runs faster than the banks. */
const water = new ShaderMaterial({
  uniforms: { wind, snow },
  transparent: true,
  depthWrite: false,
  side: 2,
  vertexShader: /* glsl */ `
    varying vec2 at;
    varying vec2 place;
    void main() {
      at = uv;
      place = position.xz;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    varying vec2 at;
    varying vec2 place;
    uniform float wind;
    uniform float snow;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
    }
    void main() {
      // The course starts and ends beyond the board.
      if (max(abs(place.x), abs(place.y)) > ${(BOARD_SIZE / 2).toFixed(2)}) discard;
      float across = at.x + sin(at.y * 0.9 + wind * 0.6) * 0.1;
      float down = at.y - wind * (1.1 - 0.5 * across * across);
      float waves = noise(vec2(across * 5.0, down * 0.9)) * 0.65 + noise(vec2(across * 11.0, down * 2.1)) * 0.35;
      float light = step(0.7, waves);
      float glint = step(0.82, waves);
      float shade = step(waves, 0.3);
      vec3 color = light > 0.5 ? mix(vec3(0.33, 0.66, 0.66), vec3(0.75, 0.93, 0.9), glint) : vec3(0.03, 0.2, 0.24);
      float alpha = max(light * 0.45, shade * 0.3);
      // In winter the banks freeze, and floes drift down the middle.
      float drifting = noise(vec2(at.x * 2.2, at.y * 1.3 - wind * 0.35));
      float ice = snow * step(0.62 - abs(at.x) * abs(at.x) * 0.42, drifting);
      float rim = ice * step(drifting, 0.66 - abs(at.x) * abs(at.x) * 0.42);
      color = mix(color, mix(vec3(0.8, 0.9, 0.96), vec3(0.4, 0.62, 0.72), rim), ice);
      gl_FragColor = vec4(color, mix(alpha, 0.9, ice));
      #include <colorspace_fragment>
    }
  `,
});

/** The stream itself. One draw call, and no work for the processor. */
export function River() {
  const geometry = buildWater();
  return <mesh geometry={geometry} material={water} renderOrder={1} />;
}
