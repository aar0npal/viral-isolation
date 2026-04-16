import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { BufferAttribute, DirectionalLight, HemisphereLight, LineSegments, Points } from "three";
import { Color, MathUtils } from "three";
import { sfx } from "../audio/audio";
import { BOARD_SIZE } from "../board/board";
import { useReducedMotion } from "../ui/useMedia";

const HALF = BOARD_SIZE / 2;
const DROPS = 900;

/** Scatter is decided once when the module loads, so rendering stays pure. */
const dropPositions = new Float32Array(DROPS * 6);
for (let i = 0; i < DROPS; i++) {
  const [x, y, z] = [(Math.random() - 0.5) * BOARD_SIZE, Math.random() * 12, (Math.random() - 0.5) * BOARD_SIZE];
  dropPositions.set([x, y, z, x - 0.06, y + 0.55, z], i * 6);
}

/** Rain streaks. One buffer, updated in place, so React never re-renders for it. */
export function Rain() {
  const ref = useRef<LineSegments>(null);

  useFrame((_, delta) => {
    const attribute = ref.current?.geometry.getAttribute("position") as BufferAttribute | undefined;
    if (!attribute) return;
    const data = attribute.array as Float32Array;
    const fall = Math.min(delta, 0.05) * 15;
    for (let i = 0; i < DROPS; i++) {
      const top = i * 6;
      const reset = data[top + 1]! - fall < -0.3 ? 12 : 0;
      data[top + 1]! += reset - fall;
      data[top + 4]! += reset - fall;
    }
    attribute.needsUpdate = true;
  });

  return (
    <lineSegments ref={ref} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[dropPositions, 3]} />
      </bufferGeometry>
      <lineBasicMaterial color="#9fc4cf" transparent opacity={0.42} />
    </lineSegments>
  );
}

const MOTES = 70;
const moteHomes = Array.from({ length: MOTES }, () => ({
  x: (Math.random() - 0.5) * BOARD_SIZE * 0.95,
  y: 0.8 + Math.random() * 2.4,
  z: (Math.random() - 0.5) * BOARD_SIZE * 0.95,
  phase: Math.random() * 6,
}));
const motePositions = new Float32Array(moteHomes.flatMap(({ x, y, z }) => [x, y, z]));

/** Fireflies near the forest, embers near the town. */
export function Motes() {
  const ref = useRef<Points>(null);

  useFrame(({ clock }) => {
    const attribute = ref.current?.geometry.getAttribute("position") as BufferAttribute | undefined;
    if (!attribute) return;
    moteHomes.forEach(({ x, y, z, phase }, i) => {
      const t = clock.elapsedTime * 0.35 + phase;
      attribute.setXYZ(i, x + Math.sin(t) * 0.8, y + Math.sin(t * 1.7) * 0.35, z + Math.cos(t * 0.8) * 0.8);
    });
    attribute.needsUpdate = true;
  });

  return (
    <points ref={ref} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[motePositions, 3]} />
      </bufferGeometry>
      <pointsMaterial color="#ffd97a" size={0.09} transparent opacity={0.85} depthWrite={false} />
    </points>
  );
}

const scratch = new Color();
const DUSK = { sky: new Color("#a9a3d8"), sun: new Color("#ffdcb0") };
const MIDNIGHT = { sky: new Color("#6f8fe0"), sun: new Color("#a9c4ff") };
const STORM = { sky: new Color("#8fa3d8"), sun: new Color("#9db4d8") };

interface LightsProps {
  rain: boolean;
  /** 0 is dusk, 1 is midnight. */
  night: number;
}

/** Dusk turns into a cold blue night as the game goes on. Rain dims everything. */
export function Lights({ rain, night }: LightsProps) {
  const sky = useRef<HemisphereLight>(null);
  const sun = useRef<DirectionalLight>(null);
  const nextFlash = useRef(3);
  const flash = useRef(0);
  const calm = useReducedMotion();

  useFrame(({ clock }, delta) => {
    if (!sky.current || !sun.current) return;
    const late = MathUtils.clamp(night, 0, 1);
    const ease = 1 - Math.exp(-delta * 1.5);
    const mix = (from: Color, to: Color) => scratch.lerpColors(from, to, late);
    sky.current.color.lerp(rain ? STORM.sky : mix(DUSK.sky, MIDNIGHT.sky), ease);
    sun.current.color.lerp(rain ? STORM.sun : mix(DUSK.sun, MIDNIGHT.sun), ease);
    sky.current.intensity = MathUtils.damp(sky.current.intensity, rain ? 1.2 : 1.8 - late * 0.3, 1.5, delta);
    sun.current.intensity = MathUtils.damp(sun.current.intensity, rain ? 1.5 : 2.6 - late * 0.5, 1.5, delta);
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
