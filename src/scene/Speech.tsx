import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Sprite } from "three";
import { plate } from "./signs";

const SECONDS = 2.2;
/** Growing and shrinking takes this part of the time. */
const EDGE = 0.08;
const SIZE = 0.92;

/** A comic-book balloon over a piece. */
export function Speech({ text }: { text: string }) {
  const ref = useRef<Sprite>(null);
  const age = useRef(0);
  const { map, aspect } = plate(text, { fill: "#e8e0d0", ink: "#0b0a0f", tail: true });
  useFrame((_, delta) => {
    if (!ref.current) return;
    age.current += delta / SECONDS;
    const t = age.current;
    ref.current.visible = t < 1;
    const size = SIZE * Math.min(1, t / EDGE, (1 - t) / EDGE);
    ref.current.scale.set(size * aspect, size, 1);
  });
  return (
    <sprite ref={ref} position={[0, 2.05, 0]} renderOrder={4} raycast={() => null}>
      <spriteMaterial map={map} depthTest={false} />
    </sprite>
  );
}
