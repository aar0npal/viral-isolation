import { useTexture } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { Suspense, useRef, useState } from "react";
import type { Mesh, MeshBasicMaterial, Sprite, Vector3 } from "three";
import { AdditiveBlending, DoubleSide, MathUtils, SRGBColorSpace } from "three";
import type { GameState, LogEntry, PlayerId } from "../engine";

type Give = Extract<LogEntry, { type: "give" }>;

const SECONDS = 2.2;
const HEIGHT = 2.1;
/** The cards are this much taller than wide. */
const RATIO = 1.4;
const TURNS = 2;

interface GiftProps {
  what: Give["what"];
  from: Vector3;
  to: Vector3;
}

/** A card leaves one hand, spins high over both and comes down in a shaft of light. */
function Gift({ what, from, to }: GiftProps) {
  const card = useRef<Sprite>(null);
  const light = useRef<Mesh>(null);
  const age = useRef(0);
  const map = useTexture(`/cards/${what}.webp`, (texture) => {
    texture.colorSpace = SRGBColorSpace;
  });
  useFrame((_, delta) => {
    if (!card.current || !light.current) return;
    age.current = Math.min(1, age.current + Math.min(delta, 0.1) / SECONDS);
    const t = age.current;
    const across = MathUtils.smoothstep(t, 0.25, 0.85);
    const size = HEIGHT * Math.min(1, t * 6, (1 - t) * 6);
    card.current.position.lerpVectors(from, to, across);
    // Up past the speech bubbles, and down again into the other hand.
    card.current.position.y += 1 + 2.8 * MathUtils.smoothstep(t, 0, 0.25) * (1 - MathUtils.smoothstep(t, 0.75, 1));
    card.current.scale.set((size / RATIO) * Math.cos(across * TURNS * 2 * Math.PI), size, 1);
    const shine = Math.sin(MathUtils.smoothstep(t, 0.35, 1) * Math.PI);
    light.current.scale.set(0.4 + shine * 0.6, 1, 0.4 + shine * 0.6);
    (light.current.material as MeshBasicMaterial).opacity = shine * 0.45;
    card.current.visible = light.current.visible = t < 1;
  });
  return (
    <>
      <sprite ref={card} renderOrder={5} raycast={() => null}>
        <spriteMaterial map={map} depthTest={false} side={DoubleSide} />
      </sprite>
      <mesh ref={light} position={[to.x, to.y + 3, to.z]} raycast={() => null}>
        <cylinderGeometry args={[0.9, 0.7, 6, 20, 1, true]} />
        <meshBasicMaterial
          color={what === "keycard" ? "#ffe14a" : "#bfe9ff"}
          transparent
          opacity={0}
          side={DoubleSide}
          blending={AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </>
  );
}

/** Every card that changes hands. Older ones stay where they are after a reload. */
export function Gifts({ log, spotOf }: { log: GameState["log"]; spotOf: (id: PlayerId) => Vector3 }) {
  const [since] = useState(() => log.at(-1)?.id ?? 0);
  return (
    <Suspense fallback={null}>
      {log
        .slice(-8)
        .filter((entry) => entry.type === "give")
        .filter((entry) => entry.id > since)
        .map(({ id, what, player, target }) => (
          <Gift key={id} what={what} from={spotOf(player)} to={spotOf(target)} />
        ))}
    </Suspense>
  );
}
