import { useTexture } from "@react-three/drei";
import type { ThreeElements } from "@react-three/fiber";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import type { Group, Mesh } from "three";
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";
import { BOARD_SIZE, NODES, toWorld } from "../board/board";
import { Fish } from "./Fish";
import { Smoke } from "./Smoke";
import { bands, Inked, toon } from "./toon";
import { buildSkirt, buildTerrain, FLOOR, WATER_LEVEL } from "./terrain";
import {
  buildBoat,
  buildDecks,
  buildDiscs,
  buildGate,
  buildHouses,
  buildScenery,
  buildShortcuts,
  buildShutters,
  buildWalls,
  GATE_AT,
  MOORINGS,
} from "./layout";

function Ground() {
  const geometry = useMemo(() => buildTerrain(), []);
  const map = useTexture("/board.webp", (texture) => {
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 8;
  });
  return (
    <mesh geometry={geometry} receiveShadow>
      <meshToonMaterial map={map} gradientMap={bands} />
    </mesh>
  );
}

/** Dark, worn boards for the table everything stands on. */
function plankTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const pen = canvas.getContext("2d")!;
  const boards = 4;
  const width = canvas.width / boards;
  for (let i = 0; i < boards; i++) {
    pen.fillStyle = ["#33272b", "#2d2327", "#372a2d", "#302529"][i]!;
    pen.fillRect(i * width, 0, width, canvas.height);
    pen.strokeStyle = "rgb(0 0 0 / 0.28)";
    pen.lineWidth = 2;
    for (let grain = 0; grain < 7; grain++) {
      const x = (i + (grain + 0.5) / 7) * width;
      pen.beginPath();
      pen.moveTo(x, 0);
      // The grain leaves the picture where it enters, so the texture repeats without a seam.
      pen.bezierCurveTo(x + 9 - (grain % 3) * 9, 170, x - 8 + (grain % 4) * 5, 340, x, canvas.height);
      pen.stroke();
    }
    pen.fillStyle = "#0b0a0f";
    pen.fillRect(i * width - 2, 0, 4, canvas.height);
    pen.fillRect(i * width, ((i * 197) % 512) - 2, width, 4);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set(9, 9);
  texture.anisotropy = 8;
  return texture;
}

/** A slab under the board, so it reads as a table-top diorama. */
function Base() {
  const skirt = useMemo(() => buildSkirt(), []);
  const planks = useMemo(() => plankTexture(), []);
  return (
    <>
      <mesh geometry={skirt}>
        <meshToonMaterial color="#3a2f33" gradientMap={bands} />
      </mesh>
      <mesh position={[0, FLOOR - 0.3, 0]} receiveShadow>
        <boxGeometry args={[BOARD_SIZE + 1.2, 0.6, BOARD_SIZE + 1.2]} />
        <meshToonMaterial color="#5a4031" gradientMap={bands} />
      </mesh>
      <mesh position={[0, FLOOR - 0.62, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[90, 40]} />
        <meshToonMaterial map={planks} gradientMap={bands} />
      </mesh>
    </>
  );
}

/** Slow ripples drifting along the river. */
function Ripples() {
  const group = useRef<Group>(null);
  const start = toWorld({ x: 70, y: 800, z: WATER_LEVEL });
  const middle = toWorld({ x: 205, y: 1100, z: WATER_LEVEL });
  const end = toWorld({ x: 540, y: 1590, z: WATER_LEVEL });
  const seeds = useMemo(
    () => Array.from({ length: 14 }, (_, i) => ({ id: i, offset: i / 14, side: ((i * 37) % 10) / 10 - 0.5 })),
    [],
  );

  useFrame(({ clock }) => {
    group.current?.children.forEach((ripple, i) => {
      const { offset, side } = seeds[i]!;
      const t = (clock.elapsedTime * 0.025 + offset) % 1;
      const [a, b, local] = t < 0.45 ? [start, middle, t / 0.45] : [middle, end, (t - 0.45) / 0.55];
      ripple.position.set(a[0] + (b[0] - a[0]) * local + side * 1.4, WATER_LEVEL, a[2] + (b[2] - a[2]) * local);
      ripple.scale.setScalar(Math.sin(t * Math.PI) * (0.7 + Math.abs(side)));
    });
  });

  return (
    <group ref={group}>
      {seeds.map(({ id }) => (
        <mesh key={id} rotation={[-Math.PI / 2, 0, 0.9]}>
          <ringGeometry args={[0.24, 0.29, 14, 1, 0, 2.4]} />
          <meshBasicMaterial color="#8fd8d2" transparent opacity={0.55} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

/** Moored boats that rock on the water. */
function Boats() {
  const geometry = useMemo(() => buildBoat(), []);
  const group = useRef<Group>(null);
  useFrame(({ clock }) => {
    group.current?.children.forEach((boat, i) => {
      const t = clock.elapsedTime * 1.1 + i * 2;
      boat.position.y = MOORINGS[i]!.at[1] + Math.sin(t) * 0.035;
      boat.rotation.set(Math.sin(t * 0.8) * 0.06, MOORINGS[i]!.turn + Math.sin(t * 0.3) * 0.05, Math.sin(t) * 0.03);
    });
  });
  return (
    <group ref={group}>
      {MOORINGS.map(({ at, turn }) => (
        <group key={turn} position={at} rotation={[0, turn, 0]}>
          <Inked geometry={geometry} fine />
        </group>
      ))}
    </group>
  );
}

function numberTexture(value: number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 96;
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#17151d";
  context.strokeStyle = "#d8cf3a";
  context.lineWidth = 7;
  context.beginPath();
  context.roundRect(8, 14, 80, 68, 6);
  context.fill();
  context.stroke();
  context.fillStyle = "#d8cf3a";
  context.font = "700 58px 'Barlow Condensed', sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(String(value), 48, 52);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** House numbers. Searched houses dim, so nobody walks back to an empty one by mistake. */
export function HouseNumbers({ searched }: { searched: readonly number[] }) {
  const signs = useMemo(
    () =>
      NODES.flatMap((node) =>
        node.house ? [{ house: node.house, at: toWorld(node), map: numberTexture(node.house) }] : [],
      ),
    [],
  );
  return signs.map(({ house, at, map }) => (
    <sprite key={house} position={[at[0], at[1] + 2.15, at[2]]} scale={0.95}>
      <spriteMaterial map={map} opacity={searched.includes(house) ? 0.3 : 1} depthWrite={false} />
    </sprite>
  ));
}

/** Boards over the windows of a house you have already searched. */
export function Shutters({ house }: { house: number }) {
  const geometry = useMemo(() => buildShutters(`h${house}`), [house]);
  return <Inked geometry={geometry} fine castShadow={false} />;
}

/** The exit gate slides up once somebody unlocks it. */
export function Gate({ open }: { open: boolean }) {
  const geometry = useMemo(() => buildGate(), []);
  const ref = useRef<Group>(null);
  useFrame((_, delta) => {
    if (!ref.current) return;
    const target = GATE_AT[1] + (open ? 1.25 : 0);
    ref.current.position.y += (target - ref.current.position.y) * Math.min(1, delta * 2);
  });
  return (
    <group ref={ref} position={GATE_AT}>
      <Inked geometry={geometry} fine />
    </group>
  );
}

const BEACON_AT = toWorld({ x: 668, y: 790, z: 3.63 });

function Beacon(props: ThreeElements["mesh"]) {
  const ref = useRef<Mesh>(null);
  useFrame(({ clock }) => {
    if (ref.current) ref.current.visible = clock.elapsedTime % 1.6 < 0.7;
  });
  return (
    <mesh ref={ref} {...props}>
      <sphereGeometry args={[0.16, 10, 8]} />
      <meshBasicMaterial color="#ff4438" />
    </mesh>
  );
}

/** Everything that never changes during a game. */
export function Village() {
  const models = useMemo(
    () => ({
      discs: buildDiscs(),
      houses: buildHouses(),
      scenery: buildScenery(),
      walls: buildWalls(),
      decks: buildDecks(),
      shortcuts: buildShortcuts(),
    }),
    [],
  );
  return (
    <>
      <Ground />
      <Base />
      <Ripples />
      <Smoke />
      <Boats />
      <Fish />
      <mesh geometry={models.discs} material={toon} receiveShadow />
      <Beacon position={BEACON_AT} />
      <Inked geometry={models.houses} />
      <Inked geometry={models.scenery} />
      <Inked geometry={models.walls} />
      <Inked geometry={models.decks} fine />
      <Inked geometry={models.shortcuts} fine />
    </>
  );
}
