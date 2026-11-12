import { DoubleSide, PlaneGeometry, ShaderMaterial } from "three";
import { toWorld } from "../board/board";
import { once } from "./once";
import { wind } from "./wind";

const WIDTH = 0.85;
/** The tips of the two gate towers. */
const POLES = [512, 574].map((y) => toWorld({ x: 1498, y, z: 3.45 }));

/** Hangs from its pole at x 0 and streams towards positive x, the way the leaves fly. */
const buildFlag = once(() => new PlaneGeometry(WIDTH, 0.42, 12, 1).translate(WIDTH / 2, 0.42, 0));

const cloth = new ShaderMaterial({
  uniforms: { wind },
  side: DoubleSide,
  vertexShader: /* glsl */ `
    uniform float wind;
    varying vec2 at;
    varying float fold;
    void main() {
      at = uv;
      vec3 p = position;
      float loose = p.x / ${WIDTH.toFixed(2)};
      float wave = p.x * 7.0 - wind * 6.0;
      p.z += sin(wave) * 0.13 * loose;
      p.y += (cos(wave * 0.7) * 0.05 - 0.12) * loose * loose;
      fold = cos(wave);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    varying vec2 at;
    varying float fold;
    void main() {
      // Two tails, a yellow stripe and an ink edge.
      if (at.x > 0.72 && abs(at.y - 0.5) < (at.x - 0.72) * 1.5) discard;
      vec3 color = abs(at.y - 0.5) < 0.12 ? vec3(0.69, 0.62, 0.04) : vec3(0.42, 0.01, 0.015);
      float edge = min(min(at.y, 1.0 - at.y) * 0.5, at.x);
      color *= edge < 0.035 ? 0.05 : fold > 0.0 ? 1.0 : 0.6;
      gl_FragColor = vec4(color, 1.0);
      #include <colorspace_fragment>
    }
  `,
});

/** Two flags over the gate, so everybody can find the way out. */
export const Flags = () =>
  POLES.map((at) => (
    <group key={at[2]} position={at}>
      <mesh position={[0, 0.3, 0]}>
        <cylinderGeometry args={[0.025, 0.03, 0.75, 5]} />
        <meshBasicMaterial color="#1d1a22" />
      </mesh>
      <mesh geometry={buildFlag()} material={cloth} />
    </group>
  ));
