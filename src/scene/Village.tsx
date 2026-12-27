import type { ThreeElements } from "@react-three/fiber";
import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Group, Mesh } from "three";
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";
import { BOARD_SIZE, NODES, toWorld } from "../board/board";
import { NewYear } from "./Fireworks";
import { Fish } from "./Fish";
import { Campfire } from "./Campfire";
import { Flags } from "./Flags";
import { Ground } from "./Ground";
import { Pumpkins } from "./Pumpkins";
import { River } from "./River";
import { isNewYear, seasonFor } from "./season";
import { snow } from "./wind";
import type { VillageLook } from "../session/villages";
import { useSettings } from "../ui/settings";
import { dayOf } from "../session/daily";
import { Windmill } from "./Windmill";
import { Winter } from "./Winter";
import { Smoke } from "./Smoke";
import { bands, Inked, toon } from "./toon";
import { buildSkirt, FLOOR } from "./terrain";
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
import { once } from "./once";

/** Dark, worn boards for the table everything stands on. */
const plankTexture = once(() => {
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
});

/** A slab under the board, so it reads as a table-top diorama. */
function Base() {
  const skirt = buildSkirt();
  const planks = plankTexture();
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

/** Moored boats that rock on the water. */
function Boats() {
  const geometry = buildBoat();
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
  const geometry = buildGate();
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

/** Everything that never changes during a game, dressed for the day. */
export function Village({ day, look }: { day?: string | undefined; look?: VillageLook | undefined }) {
  const [now] = useState(() => dayOf(new Date()));
  const today = day ?? now;
  const { village } = useSettings();
  const wanted = look ?? village;
  const season = seasonFor(today, wanted);
  useLayoutEffect(() => void (snow.value = Number(season === "winter")), [season]);
  return (
    <>
      {season === "winter" && <Winter />}
      {wanted !== "plain" && isNewYear(today) && <NewYear />}
      {season === "pumpkins" && <Pumpkins />}
      <Ground />
      <Base />
      <River />
      <Smoke />
      <Flags />
      <Windmill />
      <Campfire />
      <Boats />
      <Fish />
      <mesh geometry={buildDiscs()} material={toon} receiveShadow />
      <Beacon position={BEACON_AT} />
      <Inked geometry={buildHouses()} outside />
      <Inked geometry={buildScenery()} outside />
      <Inked geometry={buildWalls()} outside />
      <Inked geometry={buildDecks()} fine />
      <Inked geometry={buildShortcuts()} fine />
    </>
  );
}
