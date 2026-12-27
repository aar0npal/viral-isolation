import { useFrame } from "@react-three/fiber";
import { useRef, useState } from "react";
import type { Group } from "three";
import { Color, MeshBasicMaterial } from "three";
import type { NodeId } from "../board/board";
import { getNode, linksFrom, toWorld } from "../board/board";
import type { Obstacle, ObstacleKind } from "../engine";
import { Dust } from "./Dust";
import { useReducedMotion } from "../ui/useMedia";
import { model } from "./kit";
import { once } from "./once";
import { Owl } from "./Owl";
import { shake } from "./shake";
import { Inked, inkMaterial } from "./toon";

/** Where the roots of the tree are. It turns around this point. */
const ROOTS = -1.5;

/** How high the middle of the boulder lies. */
const BOULDER = 0.6;

const OBSTACLES: Record<ObstacleKind, () => ReturnType<typeof model>> = {
  trap: () =>
    model((kit) => {
      kit.box(0.7, 0.06, 0.12, "#474b54", { at: [0, 0.05, 0] });
      kit.tube(0.13, 0.13, 0.06, "#7b8088", { at: [0, 0.08, 0] }, 8);
      for (const side of [-1, 1]) {
        for (let i = 0; i <= 6; i++) {
          const angle = (i / 6) * Math.PI;
          const at = [Math.cos(angle) * 0.36, 0.1 + Math.sin(angle) * 0.14, side * Math.sin(angle) * 0.3] as const;
          kit.box(0.14, 0.07, 0.07, "#8e939b", { at, turn: [0, side * -angle + Math.PI / 2, 0] });
          kit.cone(0.045, 0.16, "#c9ced6", { at: [at[0], at[1] + 0.1, at[2]], turn: [side * -0.4, 0, 0] }, 4);
        }
      }
    }),
  vomit: () =>
    model((kit) => {
      for (let i = 0; i < 9; i++) {
        const angle = i * 2.4;
        const reach = i === 0 ? 0 : 0.22 + (i % 3) * 0.12;
        kit.ball(i === 0 ? 0.34 : 0.16 - (i % 3) * 0.03, i % 2 ? "#46c81f" : "#63ea34", {
          at: [Math.cos(angle) * reach, 0.07, Math.sin(angle) * reach],
          size: [1, 0.32, 1],
          rough: 0.03,
        });
      }
      kit.ball(0.07, "#b6ff8a", { at: [0.1, 0.18, 0.08] });
      kit.ball(0.05, "#b6ff8a", { at: [-0.14, 0.16, 0.1] });
    }),
  boulder: () =>
    model((kit) => {
      kit.ball(0.84, "#7d7a70", { at: [0, BOULDER, 0], size: [1.12, 0.84, 1.02], rough: 0.13 });
      for (const [x, z, size, color] of [
        [0.82, 0.3, 0.32, "#5b5a54"],
        [-0.84, 0.3, 0.26, "#69675f"],
        [0.46, -0.78, 0.24, "#5b5a54"],
        [-0.5, -0.74, 0.3, "#69675f"],
        [-1.12, -0.12, 0.15, "#5b5a54"],
      ] as const) {
        kit.ball(size, color, { at: [x, size * 0.6, z], rough: size * 0.17 });
      }
      kit.ball(0.36, "#5f9b45", { at: [-0.16, 1.27, -0.1], size: [1.2, 0.3, 0.9], rough: 0.04 });
      kit.ball(0.2, "#5f9b45", { at: [0.42, 1.14, 0.2], size: [1.1, 0.4, 0.9], rough: 0.03 });
      // Somebody did not look up.
      for (const side of [-1, 1]) {
        const x = side * 0.19;
        kit.group({ at: [x, 0.13, 0.82], turn: [0, side * 0.22, 0] }, () => {
          for (let i = 0; i < 4; i++) {
            const at = [0, 0, i * 0.1] as const;
            kit.ink(0.5, () =>
              kit.tube(0.1, 0.1, 0.1, i % 2 ? "#c8313a" : "#f3ead8", { at, turn: [Math.PI / 2, 0, 0] }, 8),
            );
          }
          kit.box(0.23, 0.24, 0.2, "#5a3320", { at: [0, 0.01, 0.44] });
          kit.box(0.23, 0.3, 0.16, "#5a3320", { at: [0, 0.14, 0.54], rough: 0.01 });
          kit.box(0.25, 0.42, 0.05, "#241a18", { at: [0, 0.09, 0.4 - 0.02] });
        });
      }
    }),
  tree: () =>
    model((kit) => {
      const bark = "#7a5235";
      kit.beam([ROOTS, 0.42, 0], [0.7, 0.4, 0], 0.43, bark, 9, 0.84);
      kit.beam([0.66, 0.4, 0], [1.75, 0.46, 0.05], 0.34, bark, 8, 0.6);
      // The torn end, with the roots still full of earth.
      kit.tube(0.62, 0.5, 0.2, "#3b2a20", { at: [ROOTS - 0.06, 0.46, 0], turn: [0, 0, Math.PI / 2], rough: 0.06 }, 9);
      for (let i = 0; i < 9; i++) {
        const angle = (i / 9) * Math.PI * 2 + 0.2;
        const reach = 0.66 + (i % 3) * 0.13;
        const tip = [ROOTS - 0.3, Math.max(0.05, 0.46 + Math.sin(angle) * reach), Math.cos(angle) * reach] as const;
        kit.beam([ROOTS - 0.06, 0.46 + Math.sin(angle) * 0.3, Math.cos(angle) * 0.3], tip, 0.11, "#4c3425", 5, 0.3);
      }
      // Pale scars and moss make the round trunk read from above.
      for (const [x, angle, long] of [
        [-0.85, 0.5, 0.5],
        [-0.1, -0.65, 0.38],
        [0.5, 0.35, 0.32],
      ] as const) {
        const at = [x, 0.42 + Math.cos(angle) * 0.385, Math.sin(angle) * 0.385] as const;
        kit.ink(0, () => kit.box(long, 0.05, 0.13, "#c8996a", { at, turn: [angle, 0, 0] }));
      }
      for (const [x, z] of [
        [-1.1, -0.12],
        [-0.35, 0.16],
        [0.3, -0.1],
      ] as const) {
        kit.ball(0.2, "#5f9b45", { at: [x, 0.77, z], size: [1.3, 0.35, 0.9], rough: 0.03 });
      }
      // Snapped branches, one of them holding the lamp.
      kit.beam([-0.62, 0.6, 0.12], [-0.78, 1.32, 0.34], 0.1, bark, 5, 0.6);
      kit.beam([-0.78, 1.3, 0.34], [-0.42, 1.44, 0.5], 0.06, bark, 5, 0.6);
      kit.beam([0.62, 0.55, -0.2], [0.86, 0.95, -0.82], 0.1, bark, 5, 0.45);
      // The crown fell with it.
      for (const [x, y, z, size, color] of [
        [1.75, 0.55, 0.1, 0.56, "#2f6b45"],
        [1.45, 0.42, 0.62, 0.42, "#3b8052"],
        [1.5, 0.4, -0.55, 0.45, "#28593b"],
        [2.2, 0.42, -0.25, 0.42, "#3b8052"],
        [2.15, 0.36, 0.45, 0.36, "#28593b"],
      ] as const) {
        kit.ball(size, color, { at: [x, y, z], size: [1, 0.85, 1], rough: 0.09 });
      }
    }),
};

/** The lamp somebody hung on the fallen tree. */
const LAMP = [-0.42, 1.16, 0.5] as const;
const lampModel = once(() =>
  model((kit) => {
    const [x, y, z] = LAMP;
    kit.beam([x, 1.42, z], [x, y + 0.2, z], 0.02, "#2b2830", 4);
    kit.cone(0.17, 0.12, "#2b2830", { at: [x, y + 0.17, z] }, 6);
    kit.tube(0.14, 0.14, 0.05, "#2b2830", { at: [x, y - 0.15, z] }, 6);
  }),
);
const bulb = once(() => model((kit) => kit.tube(0.1, 0.1, 0.24, "#ffffff", { at: LAMP }, 6)));

const WARNING = "#ff9a2e";
const warning = inkMaterial(0.1, WARNING);
warning.transparent = true;
warning.depthWrite = false;
const glow = new MeshBasicMaterial({ color: WARNING });
const [dim, bright] = [new Color("#5c2508"), new Color("#ffd27a")];
/** Seconds from one blink to the next. */
const BLINK = 2.4;

/** The outline and the lamp swell and fade together. With less motion they stay lit. */
function useWarning() {
  const calm = useReducedMotion();
  useFrame(({ clock }) => {
    const lit = calm ? 0.8 : 0.5 - 0.5 * Math.cos((clock.elapsedTime / BLINK) * Math.PI * 2);
    warning.opacity = 0.12 + lit * 0.88;
    glow.color.lerpColors(dim, bright, lit);
  });
}

/** What stops everybody, or infects them. A trap only waits for the Viral. */
const WARNS: Record<ObstacleKind, boolean> = { trap: false, vomit: true, boulder: true, tree: true };

/** The turn that lays something along x straight across the road through this node. */
export function acrossRoad(node: NodeId): number {
  const here = getNode(node);
  let [x, y] = [0, 0];
  for (const { kind, to } of linksFrom(node)) {
    const next = getNode(to);
    if (kind !== "path" || next.kind === "house") continue;
    // Doubled angles, so that the two ends of a straight road agree instead of cancelling out.
    const angle = 2 * Math.atan2(next.y - here.y, next.x - here.x);
    x += Math.cos(angle);
    y += Math.sin(angle);
  }
  const road = Math.atan2(y, x) / 2;
  return Math.PI / 2 - road;
}

const obstacleModels = new Map<ObstacleKind, ReturnType<typeof model>>();
const obstacleModel = (kind: ObstacleKind) => {
  const known = obstacleModels.get(kind) ?? OBSTACLES[kind]();
  obstacleModels.set(kind, known);
  return known;
};

/** Seconds each obstacle takes to arrive. */
const ARRIVAL: Record<ObstacleKind, number> = { trap: 0.35, vomit: 0.45, boulder: 1, tree: 1.35 };
const POWER: Partial<Record<ObstacleKind, number>> = { boulder: 0.8, tree: 1 };

/** Stands for a moment, then falls faster and faster, and bounces once. */
function topple(piece: Group, t: number) {
  const fall = Math.min(1, Math.max(0, (t - 0.28) / 0.58));
  const bounce = t > 0.86 ? Math.sin(((t - 0.86) / 0.14) * Math.PI) * 0.09 : 0;
  piece.rotation.z = (1 - fall ** 2.6) * (Math.PI / 2) + bounce;
  piece.scale.setScalar(Math.min(1, t * 8));
}

/** Comes rolling over the ground in ever smaller leaps. */
function roll(piece: Group, t: number) {
  const away = (1 - t) ** 1.6 * 7;
  piece.position.set(away, Math.abs(Math.sin(t * Math.PI * 2.5)) * (1 - t) * 1.6 + BOULDER, away * -0.35);
  piece.rotation.z = away * 2;
}

const pop = (piece: Group, t: number) => piece.scale.setScalar(Math.min(1, t * 1.2 + Math.sin(t * Math.PI) * 0.25));

/** Trees topple, boulders roll in, traps snap open. `fresh` obstacles arrive while everybody watches. */
export function ObstaclePiece({ node, kind, fresh }: Obstacle & { fresh: boolean }) {
  const ref = useRef<Group>(null);
  const [arriving] = useState(fresh);
  const age = useRef(arriving ? 0 : 0.999);
  const [x, y, z] = toWorld(getNode(node));
  const seconds = ARRIVAL[kind];
  useWarning();
  useFrame((_, delta) => {
    if (!ref.current || age.current >= 1) return;
    const before = age.current;
    age.current = Math.min(1, before + Math.min(delta, 0.05) / seconds);
    const t = age.current;
    if (kind === "tree") topple(ref.current, t);
    else if (kind === "boulder") roll(ref.current, t);
    else pop(ref.current, t);
    if (arriving && before < 0.86 && t >= 0.86) shake.power = Math.max(shake.power, POWER[kind] ?? 0);
  });
  // The tree turns around its roots and the boulder around its middle.
  const middle: [number, number, number] =
    kind === "tree" ? [-ROOTS, 0, 0] : kind === "boulder" ? [0, -BOULDER, 0] : [0, 0, 0];
  return (
    <group position={[x, y + 0.06, z]} rotation={[0, kind === "tree" ? acrossRoad(node) : 0, 0]} dispose={null}>
      <group position={kind === "tree" ? [ROOTS, 0, 0] : [0, 0, 0]}>
        <group ref={ref}>
          <group position={middle}>
            <Inked geometry={obstacleModel(kind)} fine />
            {WARNS[kind] && <mesh geometry={obstacleModel(kind)} material={warning} renderOrder={-1} />}
            {kind === "tree" && (
              <>
                <Inked geometry={lampModel()} fine />
                <mesh geometry={bulb()} material={glow} />
                <Owl />
              </>
            )}
          </group>
        </group>
      </group>
      {arriving && POWER[kind] && <Dust delay={seconds * 0.86 * 1.25} size={1.25} />}
    </group>
  );
}
