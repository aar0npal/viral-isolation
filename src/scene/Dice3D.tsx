import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import type { Group } from "three";
import { Quaternion, Vector3 } from "three";
import type { NodeId } from "../board/board";
import { getNode, toWorld } from "../board/board";
import { DICE, useSettings } from "../ui/settings";
import type { Triple } from "./kit";
import { model } from "./kit";
import { Inked } from "./toon";

const SIZE = 0.52;
const ROLL_SECONDS = 0.85;
const REST_SECONDS = 1.5;

const UP = new Vector3(0, 1, 0);
/** Which way each number faces on a die at rest. Opposite sides add up to seven. */
const FACES: Record<number, Triple> = {
  1: [0, 1, 0],
  2: [0, 0, 1],
  3: [1, 0, 0],
  4: [-1, 0, 0],
  5: [0, 0, -1],
  6: [0, -1, 0],
};
const CORNERS: [number, number][] = [
  [-1, -1],
  [1, 1],
  [-1, 1],
  [1, -1],
];
const SIDES: [number, number][] = [
  [-1, 0],
  [1, 0],
];

function pips(value: number): [number, number][] {
  const middle: [number, number][] = value % 2 ? [[0, 0]] : [];
  return [
    ...middle,
    ...CORNERS.slice(0, value - (value % 2) === 6 ? 4 : value - (value % 2)),
    ...(value === 6 ? SIDES : []),
  ];
}

const buildDie = ({ body, pip }: (typeof DICE)[keyof typeof DICE]) =>
  model((kit) => {
    kit.box(SIZE, SIZE, SIZE, body);
    for (const [value, [x, y, z]] of Object.entries(FACES)) {
      for (const [a, b] of pips(Number(value))) {
        const [u, v] = [a * SIZE * 0.26, b * SIZE * 0.26];
        const out = SIZE / 2;
        const at: Triple = x ? [x * out, u, v] : y ? [u, y * out, v] : [u, v, z * out];
        const turn: Triple = x ? [0, 0, Math.PI / 2] : z ? [Math.PI / 2, 0, 0] : [0, 0, 0];
        kit.tube(0.05, 0.05, 0.02, pip, { at, turn }, 8);
      }
    }
  });

interface DiceRollProps {
  dice: readonly number[];
  node: NodeId;
}

/** Throws real dice next to the piece that rolled them. They land on the numbers the rules already chose. */
export function DiceRoll({ dice, node }: DiceRollProps) {
  const { dice: set } = useSettings();
  const geometry = useMemo(() => buildDie(DICE[set]), [set]);
  const group = useRef<Group>(null);
  const age = useRef(0);
  const throws = useMemo(
    () =>
      dice.map((value, i) => ({
        id: i,
        end: new Quaternion()
          .setFromAxisAngle(UP, 0.4 + i * 1.1)
          .multiply(new Quaternion().setFromUnitVectors(new Vector3(...FACES[value]!), UP)),
        axis: new Vector3(1, 0.4 * i - 0.3, 0.6).normalize(),
        at: new Vector3(1.05 + (i % 2) * 0.72, SIZE / 2 + 0.12, 0.35 + Math.floor(i / 2) * 0.75 + (i % 2) * 0.25),
      })),
    [dice],
  );

  useFrame((_, delta) => {
    if (!group.current) return;
    age.current += Math.min(delta, 0.05);
    group.current.children.forEach((die, i) => {
      const { end, axis, at } = throws[i]!;
      const t = Math.min(1, Math.max(0, (age.current - i * 0.08) / ROLL_SECONDS));
      const left = (1 - t) ** 2;
      die.position.set(at.x + left * 3.4, at.y + Math.abs(Math.cos(t * Math.PI * 2.5)) * left * 2.6, at.z + left * 2.2);
      die.quaternion.setFromAxisAngle(axis, left * 15).multiply(end);
      const gone = Math.max(0, (age.current - ROLL_SECONDS - REST_SECONDS) / 0.25);
      die.scale.setScalar(Math.max(0.001, 1 - gone));
    });
    group.current.visible = age.current < ROLL_SECONDS + REST_SECONDS + 0.25;
  });

  return (
    <group ref={group} position={toWorld(getNode(node))} dispose={null}>
      {throws.map(({ id }) => (
        <group key={id}>
          <Inked geometry={geometry} fine />
        </group>
      ))}
    </group>
  );
}
