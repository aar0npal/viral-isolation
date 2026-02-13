import { MapControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import type { ComponentRef } from "react";
import { useEffect, useRef } from "react";
import { Vector3 } from "three";
import type { NodeId } from "../board/board";
import { BOARD_SIZE, getNode, toWorld } from "../board/board";

const MIN_DISTANCE = 7;
/** Extra room to the south, because the action bar covers the bottom of the screen. */
const FOOTER_ROOM = 3.5;

/** How far from the centre the camera may look. The further out you zoom, the closer it stays to the middle. */
const reach = (distance: number) => Math.max(2, BOARD_SIZE / 2 - 3 - (distance - MIN_DISTANCE) * 0.36);

interface CameraRigProps {
  /** The camera glides here when it changes. Dragging always wins over the glide. */
  focus: NodeId | null;
  /** Bump to jump back to the focus on request. */
  recenter: number;
}

export function CameraRig({ focus, recenter }: CameraRigProps) {
  const controls = useRef<ComponentRef<typeof MapControls>>(null);
  const goal = useRef<Vector3 | null>(null);
  const portrait = useThree((state) => state.size.width < state.size.height);

  useEffect(() => {
    if (!focus) return;
    const [x, y, z] = toWorld(getNode(focus));
    goal.current = new Vector3(x, y, z + FOOTER_ROOM / 2);
    // `recenter` is a signal: bumping it glides back to the same node.
    // oxlint-disable-next-line react/exhaustive-effect-dependencies
  }, [focus, recenter]);

  // Narrow screens start further back, so a phone shows more than two nodes.
  const pulledBack = useRef(false);
  useFrame(({ camera }, delta) => {
    const rig = controls.current;
    if (!rig) return;
    if (portrait && !pulledBack.current) camera.position.multiplyScalar(1.45);
    pulledBack.current = true;
    const limit = reach(camera.position.distanceTo(rig.target));
    const clampX = (value: number) => Math.min(limit, Math.max(-limit, value));
    const clampZ = (value: number) => Math.min(limit + FOOTER_ROOM, Math.max(-limit, value));
    if (goal.current) {
      goal.current.set(clampX(goal.current.x), goal.current.y, clampZ(goal.current.z));
      const step = goal.current
        .clone()
        .sub(rig.target)
        .multiplyScalar(1 - Math.exp(-delta * 3.2));
      rig.target.add(step);
      camera.position.add(step);
      if (rig.target.distanceTo(goal.current) < 0.05) goal.current = null;
    }
    // Keep the board in view however far someone drags.
    const x = clampX(rig.target.x);
    const z = clampZ(rig.target.z);
    camera.position.x += x - rig.target.x;
    camera.position.z += z - rig.target.z;
    rig.target.set(x, rig.target.y, z);
  });

  return (
    <MapControls
      ref={controls}
      makeDefault
      minDistance={MIN_DISTANCE}
      maxDistance={portrait ? 48 : 36}
      minPolarAngle={0.25}
      maxPolarAngle={1.12}
      enableDamping
      dampingFactor={0.12}
      zoomToCursor
      onStart={() => {
        goal.current = null;
      }}
    />
  );
}
