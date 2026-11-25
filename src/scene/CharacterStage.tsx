import { Canvas, useFrame } from "@react-three/fiber";
import type { PointerEvent, RefObject } from "react";
import { useRef, useState } from "react";
import type { Group } from "three";
import type { Player } from "../engine";
import { MathUtils } from "three";
import { sfx } from "../audio/audio";
import type { Act } from "./acts";
import { ACT_SECONDS, pose } from "./acts";
import { Figure } from "./Figure";
import { bands } from "./toon";
import { Release } from "./Release";

interface Performer {
  role: Player["role"];
  look: number;
  hat?: string | undefined;
}

/** What a character does when you tap them, in turns. */
const ACTS: Record<Player["role"], { cheer: Act; trick: Act }> = {
  survivor: { cheer: "cheer", trick: "swing" },
  viral: { cheer: "mutate", trick: "lunge" },
};

/** Spins into place whenever the character changes, then sways. */
function Turntable({ role, look, hat, drag }: Performer & { drag: RefObject<number> }) {
  const group = useRef<Group>(null);
  const entrance = useRef(0);
  const hop = useRef(1);
  const [act, setAct] = useState<Act>("cheer");
  const { cheer, trick } = ACTS[role];
  const poke = () => {
    if (hop.current < 1) return;
    setAct(act === cheer ? trick : cheer);
    hop.current = 0;
    sfx.play(role === "viral" ? "bite" : "step");
  };

  useFrame(({ camera, clock }, delta) => {
    if (!group.current) return;
    entrance.current = Math.min(1, entrance.current + delta * 2.4);
    // Step back a little, or tall hats lose their top.
    camera.position.z = MathUtils.damp(camera.position.z, hat ? 6.6 : 5.3, 6, delta);
    camera.lookAt(0, 0.66 + (camera.position.z - 5.3) * 0.14, 0);
    const left = (1 - entrance.current) ** 3;
    group.current.rotation.y = drag.current + Math.sin(clock.elapsedTime * 0.6) * 0.25 - left * 5;
    hop.current = Math.min(1, hop.current + delta / ACT_SECONDS[act]);
    const { lean, hop: lift, spin, grow } = pose(act, hop.current);
    group.current.position.y = lift;
    group.current.rotation.x = lean;
    group.current.rotation.y += spin;
    group.current.scale.setScalar((1 - left * 0.4) * grow);
  });

  return (
    <group ref={group} onClick={poke}>
      <Figure role={role} look={look} hat={hat} />
    </group>
  );
}

/** A flick is this quick, and at least this long in pixels. Anything slower turns the character. */
const FLICK = { ms: 260, px: 48 };

interface StageProps extends Performer {
  /** A quick swipe: 1 asks for the next character, -1 for the one before. */
  onFlick?: (by: 1 | -1) => void;
}

/** One big character on a board node. Drag sideways to look around them. */
export default function CharacterStage({ role, look, hat, onFlick }: StageProps) {
  const drag = useRef(0);
  const start = useRef({ x: 0, at: 0 });
  const settle = ({ clientX, timeStamp }: PointerEvent) => {
    const way = clientX - start.current.x;
    if (timeStamp - start.current.at < FLICK.ms && Math.abs(way) > FLICK.px) onFlick?.(way < 0 ? 1 : -1);
  };
  const turn = (event: PointerEvent) => {
    if (event.buttons > 0) drag.current += event.movementX * 0.012;
  };
  return (
    <div
      className="size-full cursor-grab touch-pan-y active:cursor-grabbing"
      onPointerDown={({ clientX, timeStamp }) => (start.current = { x: clientX, at: timeStamp })}
      onPointerMove={turn}
      onPointerUp={settle}
    >
      <Canvas
        dpr={[1, 2]}
        camera={{ position: [0, 1.35, 5.3], fov: 26 }}
        onCreated={({ camera }) => camera.lookAt(0, 0.66, 0)}
        aria-hidden
      >
        <Release />
        <hemisphereLight args={["#aebcf0", "#4a3038", 1.9]} />
        <directionalLight position={[-3, 5, 4]} intensity={2.4} color="#ffe9cf" />
        <Turntable key={`${role}-${look}-${hat}`} role={role} look={look} hat={hat} drag={drag} />
        <mesh position={[0, -0.09, 0]}>
          <cylinderGeometry args={[0.72, 0.78, 0.14, 32]} />
          <meshToonMaterial color={role === "viral" ? "#37a34a" : "#3b82d6"} gradientMap={bands} />
        </mesh>
        <mesh position={[0, -0.12, 0]}>
          <cylinderGeometry args={[0.8, 0.83, 0.13, 32]} />
          <meshBasicMaterial color="#050407" />
        </mesh>
      </Canvas>
    </div>
  );
}
