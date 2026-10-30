import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, useState } from "react";
import type { Group } from "three";
import { Vector3 } from "three";
import { sfx } from "../audio/audio";
import type { NodeId } from "../board/board";
import { getNode, linksFrom, toWorld } from "../board/board";
import { changeSettings } from "../ui/settings";
import { model } from "./kit";
import { Speech } from "./Speech";
import { Inked } from "./toon";

const FUR = "#d9822b";

const buildBody = () =>
  model((kit) => {
    kit.ball(0.17, FUR, { at: [0, 0.24, -0.04], size: [0.8, 0.85, 1.45], rough: 0.01 });
    for (const [x, z] of [
      [-0.08, 0.12],
      [0.08, 0.12],
      [-0.08, -0.2],
      [0.08, -0.2],
    ] as const)
      kit.tube(0.035, 0.035, 0.2, FUR, { at: [x, 0.1, z] }, 5);
    kit.ball(0.14, FUR, { at: [0, 0.42, 0.2] });
    for (const x of [-0.08, 0.08]) {
      kit.cone(0.05, 0.12, FUR, { at: [x, 0.57, 0.19] }, 4);
      kit.ball(0.028, "#ffe27a", { at: [x * 0.7, 0.44, 0.32] }, 0);
    }
    kit.ball(0.02, "#e58a9a", { at: [0, 0.4, 0.34] }, 0);
    kit.box(0.05, 0.05, 0.05, "#c4161c", { at: [0, 0.31, 0.24] });
  });

const buildTail = () => model((kit) => kit.beam([0, 0, 0], [0, 0.34, -0.16], 0.03, FUR, 5, 0.7));

/** She walks beside the nodes, out of everybody's way. */
const beside = (node: NodeId) => {
  const [x, y, z] = toWorld(getNode(node));
  return new Vector3(x - 0.72, y, z + 0.25);
};

const HOME: NodeId = "n2";
const STROLL = 1.5;

/** The village cat. She wanders where she likes, takes no part in the game, and can be petted. */
export function Cat() {
  const body = useMemo(() => buildBody(), []);
  const tail = useMemo(() => buildTail(), []);
  const [pets, setPets] = useState(0);
  const root = useRef<Group>(null);
  const tailEnd = useRef<Group>(null);
  const walk = useRef({ from: HOME, to: HOME, t: 0, rest: 4 });

  useFrame(({ clock }, delta) => {
    if (!root.current) return;
    const state = walk.current;
    if (state.rest > 0) {
      state.rest -= delta;
      if (state.rest <= 0) {
        const ways = linksFrom(state.to).filter((link) => link.kind === "path" && getNode(link.to).kind !== "house");
        // She rarely turns back the way she came.
        const onward = ways.filter((link) => link.to !== state.from);
        const next = (onward.length > 0 ? onward : ways)[Math.floor(Math.random() * Math.max(1, onward.length))];
        walk.current = { from: state.to, to: next?.to ?? state.to, t: 0, rest: 0 };
      }
    } else {
      state.t = Math.min(1, state.t + delta / STROLL);
      const [a, b] = [beside(state.from), beside(state.to)];
      root.current.position.lerpVectors(a, b, state.t);
      root.current.position.y += Math.abs(Math.sin(state.t * Math.PI * 5)) * 0.04;
      if (a.distanceTo(b) > 0.1) root.current.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
      if (state.t >= 1) state.rest = Math.random() < 0.35 ? 3 + Math.random() * 7 : 0.01;
    }
    tailEnd.current?.rotation.set(
      Math.sin(clock.elapsedTime * 2.1) * 0.12,
      0,
      Math.sin(clock.elapsedTime * 1.4) * 0.45,
    );
  });

  const pet = () => {
    sfx.play("meow");
    setPets(pets + 1);
    changeSettings({ petted: true });
    walk.current.rest = 4;
  };

  return (
    <group
      ref={root}
      position={beside(HOME)}
      onClick={(event) => {
        event.stopPropagation();
        pet();
      }}
      onPointerOver={() => void (document.body.style.cursor = "pointer")}
      onPointerOut={() => void (document.body.style.cursor = "")}
    >
      {pets > 0 && <Speech key={pets} text={pets === 1 ? "Meow! You may wear my ears." : "Meow!"} />}
      <group scale={1.15}>
        <Inked geometry={body} fine />
        <group ref={tailEnd} position={[0, 0.28, -0.26]}>
          <Inked geometry={tail} fine />
        </group>
      </group>
      {/* Easier to hit with a finger than a cat is. */}
      <mesh position={[0, 0.35, 0]}>
        <sphereGeometry args={[0.55, 8, 6]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}
