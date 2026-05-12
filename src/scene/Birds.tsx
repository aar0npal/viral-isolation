import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Group } from "three";
import { DoubleSide } from "three";
import { sfx } from "../audio/audio";
import { BOARD_SIZE } from "../board/board";
import { useReducedMotion } from "../ui/useMedia";

const FLOCK = [
  [0, 0, 0],
  [-0.9, 0.3, 0.8],
  [-0.8, -0.2, -0.9],
  [-1.9, 0.2, 1.7],
  [-2, 0.1, -1.6],
] as const;
/** Seconds between two flights, including the flight itself. */
const EVERY = 34;
const FLIGHT = 13;

/** One wing: a triangle from the body out along z. The flock flies towards positive x. */
const WING = new Float32Array([0.14, 0, 0, -0.14, 0, 0, -0.08, 0, 0.62]);

/** Crows that cross the village now and then. */
export function Birds() {
  const flock = useRef<Group>(null);
  const calm = useReducedMotion();
  const lastFlight = useRef(-1);
  useFrame(({ clock }) => {
    if (!flock.current) return;
    const now = clock.elapsedTime + 20;
    const t = (now % EVERY) / FLIGHT;
    flock.current.visible = t < 1 && !calm;
    if (!flock.current.visible) return;
    const flight = Math.floor(now / EVERY);
    if (flight !== lastFlight.current && t > 0.3) {
      lastFlight.current = flight;
      sfx.play("caw");
    }
    // Every flight takes another line over the board.
    const heading = flight * 2.4;
    const along = (t - 0.5) * BOARD_SIZE * 2.2;
    flock.current.position.set(Math.cos(heading) * along, 7 + Math.sin(t * 9) * 0.3, -Math.sin(heading) * along);
    flock.current.rotation.y = heading;
    flock.current.children.forEach((bird, i) => {
      // They beat their wings for a while, then glide.
      const beat = Math.sin(now * 0.9 + i) > -0.3 ? Math.sin(now * 13 + i * 1.7) * 0.7 : 0.15;
      bird.children[0]!.rotation.x = beat;
      bird.children[1]!.rotation.x = Math.PI - beat;
    });
  });
  return (
    <group ref={flock} visible={false}>
      {FLOCK.map((at) => (
        <group key={at.join()} position={[...at]}>
          {[0, 1].map((side) => (
            <mesh key={side}>
              <bufferGeometry>
                <bufferAttribute attach="attributes-position" args={[WING, 3]} />
              </bufferGeometry>
              <meshBasicMaterial color="#07060a" side={DoubleSide} />
            </mesh>
          ))}
          <mesh scale={[0.2, 0.06, 0.06]}>
            <icosahedronGeometry args={[1, 0]} />
            <meshBasicMaterial color="#07060a" />
          </mesh>
        </group>
      ))}
    </group>
  );
}
