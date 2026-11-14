import {
  DoubleSide,
  Float32BufferAttribute,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  ShaderMaterial,
} from "three";
import { NODES, toWorld } from "../board/board";
import { once } from "./once";
import { wind } from "./wind";

const EACH = 3;
/** They hunt around the roofs with an odd number. The others have smoke. */
const ROOFS = NODES.filter((node) => node.house && node.house % 2 === 1).map(toWorld);

/** Two ragged wings along x, copied for every bat. */
const buildBats = once(() => {
  const geometry = new InstancedBufferGeometry();
  const wing = [0, 0, -0.07, 0.17, 0, -0.1, 0.3, 0, 0.05, 0, 0, 0.09, 0.14, 0, 0.03];
  const other = wing.map((value, i) => (i % 3 === 0 ? -value : value));
  geometry.setAttribute("position", new Float32BufferAttribute([...wing, ...other], 3));
  geometry.setIndex([0, 1, 4, 1, 2, 4, 0, 4, 3, 5, 9, 6, 6, 9, 7, 5, 8, 9]);
  const homes = ROOFS.flatMap(([x, y, z], i) =>
    Array.from({ length: EACH }, (_, bat) => [x, y + 2, z, i + bat * 0.37]),
  );
  geometry.setAttribute("home", new InstancedBufferAttribute(new Float32Array(homes.flat()), 4));
  geometry.instanceCount = homes.length;
  return geometry;
});

const material = new ShaderMaterial({
  uniforms: { wind },
  side: DoubleSide,
  vertexShader: /* glsl */ `
    attribute vec4 home;
    uniform float wind;
    vec3 path(float t) {
      return vec3(sin(t * 1.3) * 1.7 + sin(t * 2.9) * 0.5, sin(t * 2.3) * 0.45, cos(t * 1.1) * 1.5 + cos(t * 3.1) * 0.4);
    }
    void main() {
      float t = wind * 1.25 + home.w * 11.0;
      vec3 at = path(t);
      vec3 way = path(t + 0.05) - at;
      float turn = atan(way.x, way.z);
      vec3 p = position;
      p.y += abs(p.x) * sin(wind * 21.0 + home.w * 9.0) * 0.9;
      p.xz = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * p.xz;
      gl_Position = projectionMatrix * viewMatrix * vec4(home.xyz + at + p, 1.0);
    }
  `,
  fragmentShader: "void main() { gl_FragColor = vec4(0.012, 0.01, 0.016, 1.0); }",
});

/** Bats come out once the night has set in. */
export const Bats = () => <mesh geometry={buildBats()} material={material} frustumCulled={false} />;
