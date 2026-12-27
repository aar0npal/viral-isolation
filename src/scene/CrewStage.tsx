import { Canvas, invalidate, useFrame } from "@react-three/fiber";
import type { RefObject } from "react";
import { useEffect, useRef } from "react";
import type { Group } from "three";
import { MathUtils } from "three";
import type { Seat } from "../engine";
import { useReducedMotion } from "../ui/useMedia";
import type { Act } from "./acts";
import { ACT_SECONDS, pose } from "./acts";
import { Figure } from "./Figure";
import { Release } from "./Release";
import { bands } from "./toon";

export type CrewMember = Pick<Seat, "id" | "role" | "look" | "hat">;

export interface CrewStageProps {
  /** From left to right. Null is a free place. */
  places: readonly (CrewMember | null)[];
  chosen: string;
  /** Walks up to the chosen one. The others step back. */
  close: boolean;
  /** Who was tapped last, and how often anybody was. */
  poked: { id: string; times: number } | null;
  /** How far the chosen one is turned by hand. */
  turnRef: RefObject<number>;
}

/** Breathing needs no more than this. Anything faster asks for its own frames. */
const IDLE_FPS = 24;
const FOV = 26;
/** How much of the world fits into the picture, one step away from the camera. */
const SPREAD = 2 * Math.tan(MathUtils.degToRad(FOV / 2));
const ELBOW_ROOM = 1.02;
const LOWEST_VIEW = 2.5;
const CLOSE_VIEW = 2.9;

/** How far away the camera stands to get everybody in. */
const farOff = (places: number, aspect: number) => Math.max((places * ELBOW_ROOM) / aspect, LOWEST_VIEW) / SPREAD;

/** The middle of a place. Each is as wide as its column on the page, so names and taps line up. */
const middleOf = (place: number, places: number, aspect: number) =>
  ((place + 0.5) / places - 0.5) * farOff(places, aspect) * SPREAD * aspect;

const near = (a: number, b: number) => Math.abs(a - b) < 0.002;

/** Everybody at the table, side by side. */
export default function CrewStage(props: CrewStageProps) {
  const still = useReducedMotion();
  useEffect(() => {
    if (still) return;
    const timer = setInterval(() => invalidate(), 1000 / IDLE_FPS);
    return () => clearInterval(timer);
  }, [still]);
  const { places, chosen, close, poked, turnRef } = props;
  return (
    <Canvas
      frameloop="demand"
      dpr={[1, 2]}
      camera={{ position: [0, 1.4, 9], fov: FOV }}
      aria-hidden
      className="pointer-events-none!"
    >
      <Release />
      <hemisphereLight args={["#aebcf0", "#4a3038", 1.9]} />
      <directionalLight position={[-3, 5, 4]} intensity={2.4} color="#ffe9cf" />
      <Eye places={places} chosen={chosen} close={close} still={still} />
      {places.map((member, place) =>
        member ? (
          <Member
            key={member.id}
            {...member}
            place={place}
            places={places.length}
            chosen={member.id === chosen}
            close={close}
            pokes={poked?.id === member.id ? poked.times : 0}
            turnRef={turnRef}
            still={still}
          />
        ) : null,
      )}
    </Canvas>
  );
}

/** The camera: everybody from afar, or one of them up close. */
function Eye({
  places,
  chosen,
  close,
  still,
}: Pick<CrewStageProps, "places" | "chosen" | "close"> & { still: boolean }) {
  const begun = useRef(false);
  useFrame(({ camera, size }, delta) => {
    const aspect = size.width / size.height;
    const place = places.findIndex((member) => member?.id === chosen);
    const x = close ? middleOf(place, places.length, aspect) : 0;
    const z = close ? CLOSE_VIEW / SPREAD : farOff(places.length, aspect);
    // The names below the feet need their room.
    const y = z * SPREAD * (close ? 0.18 : 0.27) - 0.05;
    const { position } = camera;
    const rate = still || !begun.current ? Infinity : 7;
    begun.current = true;
    const go = (from: number, to: number) =>
      near(from, to) ? to : MathUtils.damp(from, to, rate, Math.min(delta, 0.05));
    position.set(go(position.x, x), go(position.y, y + 0.3), go(position.z, z));
    camera.lookAt(position.x, position.y - 0.3, 0);
    if (position.x !== x || position.z !== z) invalidate();
  });
  return null;
}

interface MemberProps extends CrewMember {
  place: number;
  places: number;
  chosen: boolean;
  close: boolean;
  pokes: number;
  turnRef: RefObject<number>;
  still: boolean;
}

function Member({ role, look, hat, place, places, chosen, close, pokes, turnRef, still }: MemberProps) {
  const spot = useRef<Group>(null);
  const body = useRef<Group>(null);
  /** Runs from 0 to 1 while they spin into view, and again for everything new they put on. */
  const entrance = useRef(0);
  const acting = useRef(1);
  const costume = `${role}-${look}-${hat}`;
  const worn = useRef(costume);
  const act: Act = role === "viral" ? (pokes % 2 ? "mutate" : "lunge") : pokes % 2 ? "cheer" : "swing";
  useEffect(() => {
    if (pokes > 0) acting.current = 0;
  }, [pokes]);

  useFrame(({ size }, delta) => {
    if (!spot.current || !body.current) return;
    if (worn.current !== costume) entrance.current = 0;
    worn.current = costume;
    const passed = Math.min(delta, 0.05);
    const { position } = spot.current;
    const x = middleOf(place, places, size.width / size.height);
    const z = close && !chosen ? -6 : 0;
    // Whoever is new starts in their own place.
    const settled = still || entrance.current === 0;
    position.x = settled || near(position.x, x) ? x : MathUtils.damp(position.x, x, 8, passed);
    position.z = settled || near(position.z, z) ? z : MathUtils.damp(position.z, z, 8, passed);
    entrance.current = still ? 1 : Math.min(1, entrance.current + passed * 2.4);
    acting.current = still ? 1 : Math.min(1, acting.current + passed / ACT_SECONDS[act]);
    const left = (1 - entrance.current) ** 3;
    const { lean, hop, spin, grow } = pose(act, acting.current);
    body.current.position.y = hop;
    body.current.rotation.set(lean, (chosen && close ? turnRef.current : 0) - left * 5 + spin, 0);
    body.current.scale.setScalar((1 - left * 0.4) * grow);
    if (entrance.current < 1 || acting.current < 1 || position.x !== x || position.z !== z) invalidate();
  });

  return (
    <group ref={spot}>
      <group ref={body}>
        <Figure role={role} look={look} hat={hat} />
      </group>
      <mesh position={[0, -0.07, 0]}>
        <cylinderGeometry args={[0.44, 0.47, 0.1, 28]} />
        <meshToonMaterial color={chosen ? "#e2d940" : role === "viral" ? "#37a34a" : "#3b82d6"} gradientMap={bands} />
      </mesh>
      <mesh position={[0, -0.09, 0]}>
        <cylinderGeometry args={[0.49, 0.51, 0.1, 28]} />
        <meshBasicMaterial color="#050407" />
      </mesh>
    </group>
  );
}
