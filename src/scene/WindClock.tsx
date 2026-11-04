import { useFrame } from "@react-three/fiber";
import { useReducedMotion } from "../ui/useMedia";
import { wind } from "./wind";

/** Moves the clock that every tree, leaf and wave reads on the graphics card. */
export function WindClock() {
  const calm = useReducedMotion();
  useFrame((_, delta) => {
    if (!calm) wind.value += Math.min(delta, 0.1);
  });
  return null;
}
