import { MapControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import type { ComponentRef, Ref } from "react";
import { useEffect, useEffectEvent, useImperativeHandle, useRef } from "react";
import { Fog, MathUtils, Vector3 } from "three";
import type { NodeId } from "../board/board";
import { BOARD_SIZE, getNode, toWorld } from "../board/board";
import { shake } from "./shake";
import { useReducedMotion } from "../ui/useMedia";

const MIN_DISTANCE = 7;
const PORTRAIT_ROOM = 1.45;
/** The action bar covers the bottom of the screen, so the camera looks a little below its goal. */
const FOOTER_ROOM = 1.2;
/** How far from the centre the camera may look. */
const EDGE = BOARD_SIZE / 2 + 1;
/** The camera stops this far inside the edge, so the screen shows the village and not the table. */
const INSET = 3;
/** On a phone it stops earlier: more at the bottom, where a tall screen shows the most. */
const PHONE_INSET = 4.5;
const PHONE_FOOT = 5.5;
const PHONE_HEAD = 4.5;
const UP = new Vector3(0, 1, 0);

/** What buttons and keys can do to the camera. */
export interface CameraMoves {
  /** Walks around the board, in quarter turns. */
  turn: (quarters: number) => void;
  /** Below 1 comes closer. */
  zoom: (factor: number) => void;
}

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
  ref?: Ref<CameraMoves>;
}

export function CameraRig({ focus, recenter, overview, begun, jolt, ref }: CameraRigProps) {
  const controls = useRef<ComponentRef<typeof MapControls>>(null);
  const goal = useRef<Vector3 | null>(null);
  const portrait = useThree((state) => state.size.width < state.size.height);

  const wantedDistance = useRef<number | null>(null);
  const beforeOverview = useRef<number | null>(null);
  /** Radians still to go. */
  const turnLeft = useRef(0);
  /** Narrow screens start further back, so a phone shows more than two nodes. */
  const pulledBack = useRef(false);
  const calm = useReducedMotion();
  const farthest = portrait ? 82 : 38;

  useImperativeHandle(
    ref,
    () => ({
      turn: (quarters) => {
        turnLeft.current += (quarters * Math.PI) / 2;
      },
      zoom: (factor) => {
        const rig = controls.current;
        if (!rig) return;
        const now = wantedDistance.current ?? rig.object.position.distanceTo(rig.target);
        wantedDistance.current = MathUtils.clamp(now * factor, MIN_DISTANCE, farthest);
      },
    }),
    [farthest],
  );

  useEffect(() => {
    if (jolt > 0) shake.power = 1;
  }, [jolt]);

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
    const rig = controls.current;
    if (!focus || !rig) return;
    const below = rig.object.position.clone().sub(rig.target).setY(0).setLength(FOOTER_ROOM);
    const [x, y, z] = toWorld(getNode(focus));
    const inside = (at: number, room: number) => MathUtils.clamp(at, room - BOARD_SIZE / 2, BOARD_SIZE / 2 - room);
    const spot = new Vector3(inside(x, portrait ? PHONE_INSET : INSET), y, inside(z, INSET));
    goal.current = (overview ? new Vector3() : spot).add(below);
    if (portrait && !overview) {
      const down = below.normalize();
      const reach = goal.current.dot(down);
      const wanted = MathUtils.clamp(reach, PHONE_HEAD - BOARD_SIZE / 2, BOARD_SIZE / 2 - PHONE_FOOT);
      goal.current.addScaledVector(down, wanted - reach);
    }
    // `recenter` is a signal: bumping it glides back to the same node.
    // oxlint-disable-next-line react/exhaustive-effect-dependencies
  }, [focus, recenter, overview, portrait]);

  useFrame(({ camera, clock, scene }, delta) => {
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
    if (Math.abs(turnLeft.current) > 0.001) {
      const step = turnLeft.current * (1 - Math.exp(-delta * 7));
      turnLeft.current -= step;
      const arm = camera.position.clone().sub(rig.target).applyAxisAngle(UP, step);
      camera.position.copy(rig.target).add(arm);
    }
    if (goal.current) {
      const step = goal.current
        .clone()
        .sub(rig.target)
        .multiplyScalar(1 - Math.exp(-delta * 4.5));
      rig.target.add(step);
      camera.position.add(step);
      if (rig.target.distanceTo(goal.current) < 0.05) goal.current = null;
    }
    // Keep the board in view however far someone drags.
    const x = MathUtils.clamp(rig.target.x, -EDGE, EDGE);
    const z = MathUtils.clamp(rig.target.z, -EDGE, EDGE);
    camera.position.x += x - rig.target.x;
    camera.position.z += z - rig.target.z;
    rig.target.set(x, rig.target.y, z);
    if (calm) shake.power = 0;
    if (shake.power > 0.01) {
      // Only the view turns. The controls keep their own position, so the shake leaves no drift.
      shake.power = MathUtils.damp(shake.power, 0, 5, delta);
      const time = clock.elapsedTime * 40;
      camera.rotateZ(Math.sin(time) * 0.012 * shake.power);
      camera.rotateX(Math.sin(time * 1.3) * 0.01 * shake.power);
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
        turnLeft.current = 0;
      }}
    />
  );
}
