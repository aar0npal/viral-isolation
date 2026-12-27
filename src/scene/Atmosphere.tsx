import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { DirectionalLight, HemisphereLight, WebGLProgramParametersWithUniforms } from "three";
import { BufferAttribute, BufferGeometry, Color, LineBasicMaterial, MathUtils, PointsMaterial } from "three";
import { sfx } from "../audio/audio";
import { BOARD_SIZE } from "../board/board";
import { useSettings } from "../ui/settings";
import { useReducedMotion } from "../ui/useMedia";
import { once } from "./once";
import { wind } from "./wind";

const HALF = BOARD_SIZE / 2;
const DROPS = 1500;
const MOTES = 70;

/** Moves points on the graphics card. The browser uploads them once and never touches them again. */
const drift = (attributes: string, move: string) => (shader: WebGLProgramParametersWithUniforms) => {
  shader.uniforms.wind = wind;
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", `#include <common>\nuniform float wind;\n${attributes}`)
    .replace("#include <begin_vertex>", `#include <begin_vertex>\n${move}`);
};

const scattered = (reach: number) => (Math.random() - 0.5) * BOARD_SIZE * reach;

const buildRain = once(() => {
  const drops = Array.from({ length: DROPS }, () => [scattered(1), Math.random() * 12.3, scattered(1)]);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(drops.flatMap((at) => [...at, ...at])), 3));
  geometry.setAttribute("tip", new BufferAttribute(new Float32Array(drops.flatMap(() => [0, 1])), 1));
  return geometry;
});
const streaks = new LineBasicMaterial({ color: "#d3ecf5", transparent: true, opacity: 0.5 });
streaks.onBeforeCompile = drift(
  "attribute float tip;",
  "transformed.y = mod(position.y - wind * 15.0, 12.3) - 0.3;\ntransformed += tip * vec3(-0.06, 0.55, 0.0);",
);

export const Rain = () => <lineSegments geometry={buildRain()} material={streaks} frustumCulled={false} />;

const buildMotes = once(() => {
  const homes = Array.from({ length: MOTES }, () => [scattered(0.95), 0.8 + Math.random() * 2.4, scattered(0.95)]);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(homes.flat()), 3));
  geometry.setAttribute("phase", new BufferAttribute(new Float32Array(homes.map(() => Math.random() * 6)), 1));
  return geometry;
});
const glow = new PointsMaterial({ color: "#ffd97a", size: 0.09, transparent: true, opacity: 0.85, depthWrite: false });
glow.onBeforeCompile = drift(
  "attribute float phase;",
  "float t = wind * 0.35 + phase;\ntransformed += vec3(sin(t) * 0.8, sin(t * 1.7) * 0.35, cos(t * 0.8) * 0.8);",
);

/** Fireflies near the forest, embers near the town. */
export const Motes = () => <points geometry={buildMotes()} material={glow} frustumCulled={false} />;

const FLAKES = 700;
const buildSnow = once(() => {
  const homes = Array.from({ length: FLAKES }, () => [scattered(1.1), Math.random() * 11, scattered(1.1)]);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(homes.flat()), 3));
  geometry.setAttribute("phase", new BufferAttribute(new Float32Array(homes.map(() => Math.random() * 6)), 1));
  return geometry;
});
const flakes = new PointsMaterial({ color: "#f2f6ff", size: 0.13, transparent: true, opacity: 0.9, depthWrite: false });
flakes.onBeforeCompile = drift(
  "attribute float phase;",
  `transformed.y = mod(position.y - wind * (0.7 + phase * 0.08), 11.0) - 0.3;
   transformed.x += sin(wind * 0.9 + phase) * 0.35;
   transformed.z += cos(wind * 0.7 + phase * 2.0) * 0.35;`,
);

/** Slow flakes that swing on their way down. */
export const Snow = () => <points geometry={buildSnow()} material={flakes} frustumCulled={false} />;

const scratch = new Color();
const DUSK = { sky: new Color("#a9a3d8"), sun: new Color("#ffdcb0") };
const MIDNIGHT = { sky: new Color("#6f8fe0"), sun: new Color("#a9c4ff") };
const STORM = { sky: new Color("#b3c1ea"), sun: new Color("#c9d8f2") };

interface LightsProps {
  rain: boolean;
  /** 0 is dusk, 1 is midnight. */
  night: number;
}

/** Dusk turns into a cold blue night as the game goes on. Rain turns it grey, but never too dark to play. */
export function Lights({ rain, night }: LightsProps) {
  const sky = useRef<HemisphereLight>(null);
  const sun = useRef<DirectionalLight>(null);
  const nextFlash = useRef(3);
  const flash = useRef(0);
  const calm = useReducedMotion();
  const { light } = useSettings();

  useFrame(({ clock }, delta) => {
    if (!sky.current || !sun.current) return;
    const late = MathUtils.clamp(night, 0, 1);
    const ease = 1 - Math.exp(-delta * 1.5);
    const mix = (from: Color, to: Color) => scratch.lerpColors(from, to, late);
    sky.current.color.lerp(rain ? STORM.sky : mix(DUSK.sky, MIDNIGHT.sky), ease);
    sun.current.color.lerp(rain ? STORM.sun : mix(DUSK.sun, MIDNIGHT.sun), ease);
    sky.current.intensity = MathUtils.damp(sky.current.intensity, (rain ? 1.9 : 1.8 - late * 0.3) * light, 1.5, delta);
    sun.current.intensity = MathUtils.damp(sun.current.intensity, (rain ? 2 : 2.6 - late * 0.5) * light, 1.5, delta);
    if (!rain || calm) return;
    if (clock.elapsedTime > nextFlash.current) {
      nextFlash.current = clock.elapsedTime + 5 + Math.random() * 9;
      flash.current = 1;
      sfx.play("thunder");
    }
    // Lightning flickers twice, then the dark closes in again.
    flash.current = Math.max(0, flash.current - delta * 1.8);
    const t = flash.current;
    if (t > 0.8 || (t > 0.45 && t < 0.62)) sky.current.intensity = 5;
  });

  return (
    <>
      <hemisphereLight ref={sky} args={["#a9a3d8", "#3a2a30", 1.8]} />
      <directionalLight
        ref={sun}
        position={[-14, 24, 12]}
        intensity={2.6}
        color="#ffdcb0"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0006}
        shadow-normalBias={0.04}
        shadow-camera-left={-HALF - 3}
        shadow-camera-right={HALF + 3}
        shadow-camera-top={HALF + 3}
        shadow-camera-bottom={-HALF - 3}
        shadow-camera-far={60}
      />
    </>
  );
}
