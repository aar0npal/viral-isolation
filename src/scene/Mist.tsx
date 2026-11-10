import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Group } from "three";
import { CanvasTexture, MathUtils, Sprite } from "three";
import { BOARD_SIZE } from "../board/board";
import { once } from "./once";

/** Where each bank starts, how wide it is, and how fast it drifts. Low ground first. */
const BANKS = [
  { x: -9, z: 6, wide: 9, speed: 0.22 },
  { x: -4, z: 9, wide: 11, speed: 0.16 },
  { x: 3, z: 7, wide: 8, speed: 0.27 },
  { x: 8, z: 3, wide: 10, speed: 0.19 },
  { x: -7, z: -1, wide: 8, speed: 0.24 },
  { x: 1, z: 1, wide: 7, speed: 0.3 },
  { x: 9, z: -5, wide: 9, speed: 0.18 },
  { x: -2, z: -7, wide: 10, speed: 0.21 },
];
const EDGE = BOARD_SIZE / 2;
const THICKEST = 0.2;

const softCloud = once(() => {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const pen = canvas.getContext("2d")!;
  const fade = pen.createRadialGradient(32, 32, 0, 32, 32, 32);
  fade.addColorStop(0, "#ffffff");
  fade.addColorStop(0.5, "#ffffff66");
  fade.addColorStop(1, "#ffffff00");
  pen.fillStyle = fade;
  pen.fillRect(0, 0, 64, 64);
  return new CanvasTexture(canvas);
});

/** Banks of mist that roll in as the night gets late. */
export function Mist({ night }: { night: number }) {
  const group = useRef<Group>(null);
  const cloud = softCloud();
  useFrame(({ clock }) => {
    group.current?.children.forEach((bank, i) => {
      if (!(bank instanceof Sprite)) return;
      const { x, z, speed } = BANKS[i]!;
      const at = MathUtils.euclideanModulo(x + clock.elapsedTime * speed + EDGE, BOARD_SIZE) - EDGE;
      bank.position.set(at, 1.1 + Math.sin(clock.elapsedTime * 0.2 + i) * 0.2, z);
      // Thin at the edge of the board, so no bank pops in or out.
      bank.material.opacity = THICKEST * Math.min(1, (EDGE - Math.abs(at)) / 4) * Math.min(1, night);
    });
  });
  return (
    <group ref={group}>
      {BANKS.map(({ x, z, wide }) => (
        <sprite key={`${x} ${z}`} scale={[wide, wide * 0.32, 1]}>
          <spriteMaterial map={cloud} color="#9fb2d8" transparent opacity={0} depthWrite={false} />
        </sprite>
      ))}
    </group>
  );
}
