import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Group } from "three";
import { getNode, toWorld } from "../board/board";
import type { GameView } from "../engine";
import { canBite, survivors } from "../engine";

const WAVES = [0, 1, 2];

/** What the Viral smells: slow rings around everybody it could still bite. */
export function Scent({ view }: { view: GameView }) {
  const group = useRef<Group>(null);
  useFrame(({ clock }) => {
    group.current?.children.forEach((prey) =>
      prey.children.forEach((ring, i) => {
        const t = (clock.elapsedTime * 0.35 + i / WAVES.length) % 1;
        ring.scale.setScalar(0.5 + t * 1.5);
        ring.position.y = 0.14 + t * 0.1;
        // The ring has no light of its own to fade, so it thins out by hiding at the end.
        ring.visible = t < 0.85;
      }),
    );
  });
  return (
    <group ref={group}>
      {survivors(view)
        .filter((prey) => canBite(view, prey))
        .map((prey) => (
          <group key={prey.id} position={toWorld(getNode(prey.pos))}>
            {WAVES.map((wave) => (
              <mesh key={wave} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.72, 0.78, 28]} />
                <meshBasicMaterial color="#ff5a4d" transparent opacity={0.55} depthWrite={false} />
              </mesh>
            ))}
          </group>
        ))}
    </group>
  );
}
