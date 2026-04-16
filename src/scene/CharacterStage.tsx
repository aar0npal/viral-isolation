import { Canvas, useFrame } from "@react-three/fiber";
import type { PointerEvent, RefObject } from "react";
import { useRef } from "react";
import type { Group } from "three";
import type { Player } from "../engine";
import { MathUtils } from "three";
import { Figure } from "./Figure";
import { bands } from "./toon";

interface Performer {
  role: Player["role"];
  look: number;
  hat?: string | undefined;
}

/** Spins into place whenever the character changes, then sways. */
function Turntable({ role, look, hat, drag }: Performer & { drag: RefObject<number> }) {
  const group = useRef<Group>(null);
  const entrance = useRef(0);

  useFrame(({ camera, clock }, delta) => {
    if (!group.current) return;
    entrance.current = Math.min(1, entrance.current + delta * 2.4);
    // Step back a little, or tall hats lose their top.
    camera.position.z = MathUtils.damp(camera.position.z, hat ? 6.6 : 5.3, 6, delta);
    camera.lookAt(0, 0.66 + (camera.position.z - 5.3) * 0.14, 0);
    const left = (1 - entrance.current) ** 3;
    group.current.rotation.y = drag.current + Math.sin(clock.elapsedTime * 0.6) * 0.25 - left * 5;
    group.current.scale.setScalar(1 - left * 0.4);
  });

  return (
    <group ref={group}>
      <Figure role={role} look={look} hat={hat} />
    </group>
  );
}

/** One big character on a board node. Drag sideways to look around them. */
export default function CharacterStage({ role, look, hat }: Performer) {
  const drag = useRef(0);
  const turn = (event: PointerEvent) => {
    if (event.buttons > 0) drag.current += event.movementX * 0.012;
  };
  return (
    <div className="size-full cursor-grab touch-pan-y active:cursor-grabbing" onPointerMove={turn}>
      <Canvas
        dpr={[1, 2]}
        camera={{ position: [0, 1.35, 5.3], fov: 26 }}
        onCreated={({ camera }) => camera.lookAt(0, 0.66, 0)}
        aria-hidden
      >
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
