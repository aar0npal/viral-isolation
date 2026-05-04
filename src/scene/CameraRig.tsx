import { MapControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import type { ComponentRef } from "react";
import { useEffect, useEffectEvent, useRef } from "react";
import { Fog, MathUtils, Vector3 } from "three";
import type { NodeId } from "../board/board";
import { BOARD_SIZE, getNode, toWorld } from "../board/board";
import { useReducedMotion } from "../ui/useMedia";

const MIN_DISTANCE = 7;
const PORTRAIT_ROOM = 1.45;
/** Extra room to the south, because the action bar covers the bottom of the screen. */
const FOOTER_ROOM = 3.5;
/** The southern houses sit close to the edge, so the camera may look past it. */
const SOUTH_ROOM = 6.5;

/** How far from the centre the camera may look. The more of the board it already sees, the closer it stays. */
const reach = (visible: number) => Math.max(2, BOARD_SIZE / 2 - 1 - visible);

interface CameraRigProps {
  /** The camera glides here when it changes. Dragging always wins over the glide. */
  focus: NodeId | null;
  /** Bump to jump back to the focus on request. */
  recenter: number;
  /** Pulls back to show the whole board. */
  overview: boolean;
  /** The curtain is up, so the camera may fly in. */
  begun: boolean;
  /** Shakes the camera whenever it changes to a new number. */
  jolt: number;
}

export function CameraRig({ focus, recenter, overview, begun, jolt }: CameraRigProps) {
  const controls = useRef<ComponentRef<typeof MapControls>>(null);
  const goal = useRef<Vector3 | null>(null);
  const portrait = useThree((state) => state.size.width < state.size.height);

  const wantedDistance = useRef<number | null>(null);
  const beforeOverview = useRef<number | null>(null);
  const shake = useRef(0);
  /** Narrow screens start further back, so a phone shows more than two nodes. */
  const pulledBack = useRef(false);
  const calm = useReducedMotion();
  const farthest = portrait ? 82 : 38;

  useEffect(() => {
    if (jolt > 0 && !calm) shake.current = 1;
  }, [jolt, calm]);

  // Every game opens with a flight down to the first player.
  const flyIn = useEffectEvent(() => {
    const rig = controls.current;
    if (!rig || calm) return;
    const arm = rig.object.position.clone().sub(rig.target);
    const landing = portrait && !pulledBack.current ? arm.length() * PORTRAIT_ROOM : arm.length();
    pulledBack.current = true;
    wantedDistance.current = landing;
    rig.object.position.copy(rig.target).add(arm.setLength(landing * 2.1));
  });
  useEffect(() => {
    if (begun) flyIn();
  }, [begun]);

  useEffect(() => {
    const rig = controls.current;
    if (!rig) return;
    if (overview) {
      beforeOverview.current = rig.object.position.distanceTo(rig.target);
      wantedDistance.current = farthest;
    } else if (beforeOverview.current) {
      wantedDistance.current = beforeOverview.current;
    }
  }, [overview, farthest]);

  useEffect(() => {
    if (!focus) return;
    const [x, y, z] = overview ? [0, 0, 0] : toWorld(getNode(focus));
    goal.current = new Vector3(x, y, z + FOOTER_ROOM / 2);
    // `recenter` is a signal: bumping it glides back to the same node.
    // oxlint-disable-next-line react/exhaustive-effect-dependencies
  }, [focus, recenter, overview]);

  useFrame(({ camera, clock, scene, size }, delta) => {
    const rig = controls.current;
    if (!rig) return;
    if (portrait && !pulledBack.current) camera.position.multiplyScalar(PORTRAIT_ROOM);
    pulledBack.current = true;
    if (wantedDistance.current) {
      const arm = camera.position.clone().sub(rig.target);
      const length = MathUtils.damp(arm.length(), wantedDistance.current, 4, delta);
      camera.position.copy(rig.target).add(arm.setLength(length));
      if (Math.abs(length - wantedDistance.current) < 0.05) wantedDistance.current = null;
    }
    // The fog hides the edge of the world, never the board itself.
    if (scene.fog instanceof Fog) {
      const away = camera.position.distanceTo(rig.target);
      scene.fog.near = Math.max(34, away * 1.1);
      scene.fog.far = scene.fog.near + 46;
    }
    const tall = camera.position.distanceTo(rig.target) * 0.3;
    const limitX = reach((tall * size.width) / size.height / 1.4);
    const limitZ = reach(tall);
    const clampX = (value: number) => Math.min(limitX, Math.max(-limitX, value));
    const clampZ = (value: number) => Math.min(limitZ + SOUTH_ROOM, Math.max(-limitZ, value));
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
    if (shake.current > 0.01) {
      // Only the view turns. The controls keep their own position, so the shake leaves no drift.
      shake.current = MathUtils.damp(shake.current, 0, 5, delta);
      const time = clock.elapsedTime * 40;
      camera.rotateZ(Math.sin(time) * 0.012 * shake.current);
      camera.rotateX(Math.sin(time * 1.3) * 0.01 * shake.current);
    }
  });

  return (
    <MapControls
      ref={controls}
      makeDefault
      minDistance={MIN_DISTANCE}
      maxDistance={farthest}
      minPolarAngle={0.25}
      maxPolarAngle={1.12}
      enableDamping
      dampingFactor={0.12}
      zoomToCursor
      onStart={() => {
        goal.current = null;
        wantedDistance.current = null;
      }}
    />
  );
}
