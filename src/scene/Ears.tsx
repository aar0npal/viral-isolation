import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { MathUtils, Vector3 } from "three";
import { hear, setNature } from "../audio/audio";
import { toWorld } from "../board/board";
import { RIVER } from "./terrain";

/** Points along a stream or a shore, close enough together to measure from. */
export type Water = readonly Vector3[];
export const STREAM: Water = RIVER.slice(1).flatMap(([bx, by], i) => {
  const [ax, ay] = RIVER[i]!;
  return [0, 0.25, 0.5, 0.75].map(
    (t) => new Vector3(...toWorld({ x: ax + (bx - ax) * t, y: ay + (by - ay) * t, z: 0 })),
  );
});
/** From this far away nobody hears the water. */
const EARSHOT = 21;
const EVERY = 0.3;

/** Listens from where the camera is, a few times a second. */
export function Ears({ night, water }: { night: number; water: Water }) {
  const camera = useThree((state) => state.camera);
  const wait = useRef(0);
  useEffect(() => {
    setNature(true);
    return () => setNature(false);
  }, []);
  useFrame((_, delta) => {
    wait.current -= delta;
    if (wait.current > 0) return;
    wait.current = EVERY;
    const away = Math.min(...water.map((point) => point.distanceTo(camera.position)));
    hear({ river: MathUtils.clamp(1 - (away - 8) / (EARSHOT - 8), 0, 1) ** 1.5, night: MathUtils.clamp(night, 0, 1) });
  });
  return null;
}
