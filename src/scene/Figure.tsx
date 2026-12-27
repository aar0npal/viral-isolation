import { useFrame } from "@react-three/fiber";
import type { RefObject } from "react";
import { useRef } from "react";
import type { BufferGeometry, Group } from "three";
import type { Player } from "../engine";
import type { Body } from "./people";
import { bodyFor, JOINTS } from "./people";
import { hatGeometry } from "./hats";
import { Inked } from "./toon";
import { Hidden, PEOPLE_ORDER, personInk, personToon } from "./xray";

const PARTS = Object.keys(JOINTS) as (keyof Body)[];

interface FigureProps {
  role: Player["role"];
  look: number;
  infected?: boolean;
  hat?: string | undefined;
  /** Swing of the legs, from -1 to 1. Leave it out for someone standing still. */
  stride?: RefObject<number>;
  /** Shows them through whatever is in front. Needs a canvas with a stencil. */
  xray?: boolean;
}

/** One character who breathes, looks around and swings their limbs. */
export function Figure({ role, look, infected = false, hat, stride, xray = false }: FigureProps) {
  const limbs = useRef<Partial<Record<keyof Body, Group | null>>>({});
  const headwear = hatGeometry(hat);
  const body = bodyFor(role, look, infected, headwear ? hat : undefined);
  const undead = role === "viral" || infected;

  useFrame(({ clock }) => {
    const time = clock.elapsedTime + look * 1.7;
    const step = stride?.current ?? 0;
    const breath = Math.sin(time * (undead ? 1.6 : 2.4));
    const { armLeft, armRight, legLeft, legRight, head, torso } = limbs.current;
    armLeft?.rotation.set(undead ? -1.35 + breath * 0.1 : step * 0.9, 0, undead ? -0.09 : -0.12 - breath * 0.03);
    armRight?.rotation.set(undead ? -1.1 - breath * 0.14 : -step * 0.9, 0, undead ? 0.09 : 0.12 + breath * 0.03);
    // Long coats and gowns leave little room for the legs.
    const swing = step * (look === 4 ? (role === "viral" ? 0.22 : 0.42) : 0.8);
    legLeft?.rotation.set(-swing, 0, 0);
    legRight?.rotation.set(swing, 0, 0);
    head?.rotation.set(undead ? 0.12 : 0, Math.sin(time * 0.7) * 0.14, undead ? Math.sin(time * 0.9) * 0.16 : 0);
    torso?.scale.setY(1 + breath * 0.015);
  });

  return (
    <group scale={role === "viral" ? 1.28 : 1.12} dispose={null}>
      {PARTS.map((part) => (
        <group
          key={part}
          position={JOINTS[part]}
          ref={(group) => {
            limbs.current[part] = group;
          }}
        >
          {xray ? <Seen geometry={body[part]} undead={undead} /> : <Inked geometry={body[part]} fine />}
          {part === "head" && undead && <Eyes />}
          {part === "head" &&
            headwear &&
            (xray ? <Seen geometry={headwear} undead={undead} /> : <Inked geometry={headwear} fine />)}
        </group>
      ))}
    </group>
  );
}

/** A part of somebody, in plain sight and behind things. */
const Seen = ({ geometry, undead }: { geometry: BufferGeometry; undead: boolean }) => (
  <>
    <mesh geometry={geometry} material={personToon} renderOrder={PEOPLE_ORDER} castShadow receiveShadow />
    <mesh geometry={geometry} material={personInk} renderOrder={PEOPLE_ORDER} />
    <Hidden geometry={geometry} kind={undead ? "undead" : "living"} />
  </>
);

/** Eyes that catch the light, so you see the undead coming on the darkest night. */
const Eyes = () =>
  [-0.108, 0.108].map((x) => (
    <mesh key={x} position={[x, 0.234, 0.25]} scale={[0.044, 0.053, 0.021]}>
      <sphereGeometry args={[1, 8, 6]} />
      <meshBasicMaterial color="#fff27a" />
    </mesh>
  ));
