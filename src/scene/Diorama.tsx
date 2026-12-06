import { Canvas, useFrame } from "@react-three/fiber";
import { Suspense, use, useCallback, useState } from "react";
import { getNode, toWorld } from "../board/board";
import { useReducedMotion } from "../ui/useMedia";
import { useSettings } from "../ui/settings";
import { AutoQuality } from "./AutoQuality";
import { Lanterns } from "./Lanterns";
import { Lights, Motes } from "./Atmosphere";
import { Birds } from "./Birds";
import { Cat } from "./Cat";
import { Figure } from "./Figure";
import { CALM_FPS, Pace } from "./Pace";
import { Ready } from "./Ready";
import { Windows } from "./Windows";
import { warmVillage } from "./warm";
import { WindClock } from "./WindClock";
import { Gate, Village } from "./Village";
import { Leaves } from "./Leaves";
import { Release } from "./Release";

/** A small standoff in the town square: node, who stands there, and where they look. */
const CAST = [
  { node: "v", role: "viral", look: 2, turn: 0.5 },
  { node: "n2", role: "survivor", look: 2, turn: -2.2 },
  { node: "p2", role: "survivor", look: 7, turn: -0.4 },
  { node: "g6", role: "survivor", look: 4, turn: 0.8 },
] as const;

const NOBODY: readonly number[] = [];

/** Drifts slowly from side to side above the town. */
function DriftingCamera({ still }: { still: boolean }) {
  useFrame(({ camera, clock, size }) => {
    const t = still ? 0 : clock.elapsedTime * 0.045;
    const back = size.width < size.height ? 1.25 : 1;
    camera.position.set(Math.sin(t) * 11, (8.6 + Math.sin(t * 1.7) * 1.2) * back, (13 + Math.cos(t) * 2) * back);
    // Look past the menu: it covers the left on wide screens and the bottom on phones.
    camera.lookAt(size.width < size.height ? 0 : -3.5, 0, size.width < size.height ? 3.5 : 1);
  });
  return null;
}

/** The village behind the title screen. */
export default function Diorama({ onReady }: { onReady: () => void }) {
  use(warmVillage());
  const still = useReducedMotion();
  const [warm, setWarm] = useState(false);
  const wake = useCallback(() => setWarm(true), []);
  const simple = useSettings().graphics === "simple";
  return (
    <Canvas
      key={String(simple)}
      frameloop={warm ? "demand" : "never"}
      shadows={simple ? false : "percentage"}
      dpr={simple ? 1 : [1, 1.5]}
      camera={{ position: [0, 9, 15], fov: 40, near: 0.5, far: 120 }}
    >
      <Release />
      <color attach="background" args={["#0b0a0f"]} />
      <fog attach="fog" args={["#0b0a0f", 18, 46]} />
      <Lights rain={false} night={0.35} />
      <Suspense fallback={null}>
        <Village />
        <Ready onWarm={wake} onReady={onReady} />
      </Suspense>
      <Gate open={false} />
      {CAST.map(({ node, role, look, turn }) => {
        const [x, y, z] = toWorld(getNode(node));
        return (
          <group key={node} position={[x, y + 0.08, z]} rotation={[0, turn, 0]}>
            <Figure role={role} look={look} />
          </group>
        );
      })}
      <WindClock />
      <Motes />
      {!simple && <Leaves />}
      <Lanterns night={0.7} />
      <Windows dark={NOBODY} night={0.7} />
      <Birds />
      <Cat />
      <AutoQuality best={simple ? 1 : 1.5} fps={CALM_FPS} />
      <Pace fps={CALM_FPS} />
      <DriftingCamera still={still} />
    </Canvas>
  );
}
