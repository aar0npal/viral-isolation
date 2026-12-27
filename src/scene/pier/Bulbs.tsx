import { useMemo } from "react";
import { AdditiveBlending, BufferGeometry, Color, Float32BufferAttribute, ShaderMaterial, Vector3 } from "three";
import type { Triple } from "../kit";
import { wind } from "../wind";

const COLORS = ["#ffcf6b", "#ff6a5e", "#6fd6d0", "#ffe9b8"].map((hex) => new Color(hex));

/** Bulbs glow by themselves, so a thousand of them need no light and one draw call. */
const material = new ShaderMaterial({
  uniforms: { wind },
  transparent: true,
  depthWrite: false,
  blending: AdditiveBlending,
  vertexShader: /* glsl */ `
    attribute vec3 tint;
    attribute float seed;
    uniform float wind;
    varying vec3 light;
    void main() {
      // They light up one after another, like the ones around a sign.
      light = tint * (0.62 + 0.38 * step(0.0, sin(wind * 4.0 - seed * 2.1)));
      vec4 at = modelViewMatrix * vec4(position, 1.0);
      gl_Position = projectionMatrix * at;
      gl_PointSize = clamp(420.0 / -at.z, 5.0, 64.0);
    }
  `,
  fragmentShader: /* glsl */ `
    varying vec3 light;
    void main() {
      float away = length(gl_PointCoord - 0.5);
      float glow = smoothstep(0.5, 0.08, away) * 0.2 + step(away, 0.13);
      gl_FragColor = vec4(mix(light, vec3(1.0, 0.95, 0.8), step(away, 0.07)) * glow, 1.0);
      #include <colorspace_fragment>
    }
  `,
});

export function Bulbs({ at }: { at: readonly Triple[] }) {
  const geometry = useMemo(() => {
    const points = new BufferGeometry();
    points.setAttribute("position", new Float32BufferAttribute(at.flat(), 3));
    points.setAttribute(
      "tint",
      new Float32BufferAttribute(
        at.flatMap((_, i) => COLORS[i % COLORS.length]!.toArray()),
        3,
      ),
    );
    points.setAttribute(
      "seed",
      new Float32BufferAttribute(
        at.map((_, i) => i),
        1,
      ),
    );
    return points;
  }, [at]);
  return <points geometry={geometry} material={material} frustumCulled={false} />;
}

/** Bulbs on a wire that sags between two hooks. */
export function strung(from: Triple, to: Triple, count: number, sag = 0.35): Triple[] {
  const [a, b] = [new Vector3(...from), new Vector3(...to)];
  return Array.from({ length: count }, (_, i): Triple => {
    const t = (i + 0.5) / count;
    const { x, y, z } = new Vector3().lerpVectors(a, b, t);
    return [x, y - Math.sin(t * Math.PI) * sag, z];
  });
}

/** Bulbs around a circle that lies flat. */
export const ringed = ([x, y, z]: Triple, radius: number, count: number): Triple[] =>
  Array.from({ length: count }, (_, i): Triple => {
    const angle = (i / count) * Math.PI * 2;
    return [x + Math.cos(angle) * radius, y, z + Math.sin(angle) * radius];
  });
