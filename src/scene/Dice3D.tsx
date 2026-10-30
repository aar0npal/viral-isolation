import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import type { Group } from "three";
import { Euler, Quaternion, Vector3 } from "three";
import { DICE, useSettings } from "../ui/settings";
import { useReducedMotion } from "../ui/useMedia";
import type { Triple } from "./kit";
import { model } from "./kit";
import { Inked } from "./toon";

const SIZE = 0.52;
/** The interface waits this long before it shows the total. */
export const ROLL_MS = 700;
const ROLL_SECONDS = ROLL_MS / 1000;
const REST_SECONDS = 0.75;
const LEAVE_SECONDS = 0.22;

/** How far in front of the camera the dice land. */
const AWAY = 5;
/** Dice land with this side to the player. */
const FRONT = new Vector3(0, 0, 1);
/** A little off square, so a die still looks like a cube. */
const LEAN = new Quaternion().setFromEuler(new Euler(0.42, -0.3, 0));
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
  /** Somebody else's roll is smaller and stays out of the way. */
  mine: boolean;
}

/** Throws real dice across the screen. They land on the numbers the rules already chose. */
export function DiceRoll({ dice, mine }: DiceRollProps) {
  const { dice: set } = useSettings();
  const calm = useReducedMotion();
  const geometry = useMemo(() => buildDie(DICE[set]), [set]);
  const group = useRef<Group>(null);
  const age = useRef(calm ? ROLL_SECONDS : 0);
  const throws = useMemo(
    () =>
      dice.map((value, i) => ({
        id: i,
        end: new Quaternion()
          .setFromAxisAngle(FRONT, 0.16 - i * 0.27)
          .multiply(LEAN)
          .multiply(new Quaternion().setFromUnitVectors(new Vector3(...FACES[value]!), FRONT)),
        axis: new Vector3(0.5, 1, 0.4 * i - 0.3).normalize(),
        x: (i - (dice.length - 1) / 2) * SIZE * 1.6,
        y: (i % 2) * -0.1,
      })),
    [dice],
  );

  useFrame(({ camera, size }, delta) => {
    if (!group.current) return;
    age.current += Math.min(delta, 0.05);
    const gone = Math.max(0, (age.current - ROLL_SECONDS - REST_SECONDS) / LEAVE_SECONDS);
    group.current.visible = gone < 1;
    if (gone >= 1) return;
    // The dice belong to the screen, not to the village, so they follow the camera.
    const narrow = Math.min(1, size.width / size.height);
    group.current.quaternion.copy(camera.quaternion);
    group.current.position
      .set(0, mine ? 0.35 : 0.95, -AWAY)
      .applyQuaternion(camera.quaternion)
      .add(camera.position);
    group.current.scale.setScalar((mine ? 1 : 0.55) * (0.45 + narrow * 0.55));
    group.current.children.forEach((die, i) => {
      const { end, axis, x, y } = throws[i]!;
      const t = Math.min(1, Math.max(0, (age.current - i * 0.06) / (ROLL_SECONDS - 0.06 * (dice.length - 1))));
      const left = (1 - t) ** 2;
      const bounce = Math.abs(Math.cos(t * Math.PI * 2.5)) * left;
      die.position.set(x + left * 3.2, y - left * 1.7 + bounce * 1.5, left * 0.9);
      die.quaternion.setFromAxisAngle(axis, left * 16).multiply(end);
      die.scale.setScalar(Math.max(0.001, 1 - gone ** 2));
    });
  });

  return (
    <group ref={group} dispose={null}>
      {throws.map(({ id }) => (
        <group key={id}>
          <Inked geometry={geometry} fine castShadow={false} receiveShadow={false} />
        </group>
      ))}
    </group>
  );
}
