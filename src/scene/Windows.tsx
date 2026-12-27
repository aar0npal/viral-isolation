import { useEffect, useMemo, useRef } from "react";
import type { InstancedMesh } from "three";
import { AdditiveBlending, InstancedBufferAttribute, MathUtils, Matrix4, PlaneGeometry, ShaderMaterial } from "three";
import type { MapId } from "../board/board";
import { MAPS, toWorld } from "../board/board";
import { houseTurn } from "./layout";
import { wind } from "./wind";

const HIDDEN = new Matrix4().makeScale(0, 0, 0);
/** Two windows for every house, just in front of the painted ones. */
const panesOf = (map: MapId) =>
  MAPS[map].nodes.flatMap((node) => {
    if (!node.house) return [];
    const { house } = node;
    const home = new Matrix4().makeRotationY(houseTurn(node.id)).setPosition(...toWorld(node));
    return [-0.38, 0.38].map((x) => ({
      house,
      at: home.clone().multiply(new Matrix4().makeTranslation(x, 0.5, 0.6)),
    }));
  });

const material = new ShaderMaterial({
  uniforms: { wind, night: { value: 0 } },
  transparent: true,
  depthWrite: false,
  blending: AdditiveBlending,
  vertexShader: /* glsl */ `
    attribute float seed;
    uniform float wind;
    uniform float night;
    varying vec2 at;
    varying float light;
    void main() {
      at = uv - 0.5;
      // Candles shiver all the time. Now and then one goes out for a moment.
      float shiver = 0.85 + 0.1 * sin(wind * 9.0 + seed * 7.0) + 0.05 * sin(wind * 23.0 + seed * 3.0);
      float out_ = step(0.93, fract(sin(floor(wind * 0.45 + seed) * 78.2 + seed * 3.7) * 43758.5));
      light = shiver * (1.0 - out_) * (0.25 + night * 0.75);
      gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    varying vec2 at;
    varying float light;
    void main() {
      float pane = step(max(abs(at.x), abs(at.y)), 0.17);
      float halo = smoothstep(0.5, 0.1, length(at)) * 0.45;
      gl_FragColor = vec4(vec3(1.0, 0.62, 0.24) * light * max(pane * 0.8, halo), 1.0);
      #include <colorspace_fragment>
    }
  `,
});

interface WindowsProps {
  map?: MapId;
  /** Houses with boards over their windows. */
  dark: readonly number[];
  /** 0 is dusk, 1 is midnight. */
  night: number;
}

/** Candle light behind the windows of every house that still hides something. */
export function Windows({ map = "village", dark, night }: WindowsProps) {
  const panes = useMemo(() => panesOf(map), [map]);
  const geometry = useMemo(() => {
    const plane = new PlaneGeometry(0.6, 0.6);
    plane.setAttribute("seed", new InstancedBufferAttribute(new Float32Array(panes.map(({ house }) => house)), 1));
    return plane;
  }, [panes]);
  const mesh = useRef<InstancedMesh>(null);
  useEffect(() => {
    panes.forEach(({ at, house }, i) => mesh.current?.setMatrixAt(i, dark.includes(house) ? HIDDEN : at));
    if (mesh.current) mesh.current.instanceMatrix.needsUpdate = true;
  }, [dark, panes]);
  useEffect(() => {
    material.uniforms.night!.value = MathUtils.clamp(night, 0, 1);
  }, [night]);
  return <instancedMesh ref={mesh} args={[geometry, material, panes.length]} frustumCulled={false} />;
}
