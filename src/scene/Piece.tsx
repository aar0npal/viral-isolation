import { useFrame } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import type { Group, Mesh } from "three";
import { MathUtils, Vector3 } from "three";
import { sfx } from "../audio/audio";
import type { NodeId } from "../board/board";
import { getNode, toWorld } from "../board/board";
import type { Player } from "../engine";
import type { Act } from "./acts";
import type { BadgeKind } from "./Badge";
import { Badge } from "./Badge";
import { ACT_SECONDS, pose } from "./acts";
import { Figure } from "./Figure";
import { footstep } from "./footing";
import type { Hop, Vehicle } from "./hops";
import { hopBetween, shuffle } from "./hops";
import { passenger } from "./passenger";
import { Ride } from "./Ride";
import { Torch } from "./Torch";
import { NameTag } from "./NameTag";
import { Speech } from "./Speech";
import { useSettings } from "../ui/settings";

/** The camera goes along on a ride that takes more seconds than this. */
const LONG = 1.5;

/** Pieces on one node stand in a small circle instead of inside each other. */
export function standingSpot(node: NodeId, slot: number, crowd: number) {
  const [x, y, z] = toWorld(getNode(node));
  const isHouse = getNode(node).kind === "house";
  const spread = crowd > 1 ? 0.34 : 0;
  const angle = (slot / Math.max(crowd, 1)) * Math.PI * 2 + 0.6;
  // People in a house wait on the doorstep, where you can still see them.
  return new Vector3(x + Math.cos(angle) * spread, y + 0.08, z + Math.sin(angle) * spread + (isHouse ? 0.95 : 0));
}

interface PieceProps {
  player: Player;
  slot: number;
  crowd: number;
  active: boolean;
  /** 0 is dusk, 1 is midnight. */
  night: number;
  /** What floats over them during their turn. */
  badge: BadgeKind | null;
  /** Somebody wants to know who this is. Null while a click means a step. */
  onInspect: (() => void) | null;
  /** What just happened to them. The id restarts the act when it repeats. */
  acts: { id: number; act: Act } | null;
  /** What they are saying. The id restarts the balloon when the words repeat. */
  says: { id: number; text: string } | null;
}

export function Piece({ player, slot, crowd, active, night, badge, onInspect, acts, says }: PieceProps) {
  const { nameTags } = useSettings();
  const infected = player.role === "survivor" && player.infected;
  const root = useRef<Group>(null);
  const body = useRef<Group>(null);
  const acting = useRef({ id: acts?.id ?? 0, t: 1 });
  const stride = useRef(0);
  const footfall = useRef(-1);
  const vehicle = useRef<Vehicle | null>(null);
  const [ride, setRide] = useState<Vehicle | null>(null);
  const ring = useRef<Mesh>(null);
  const queue = useRef<Hop[]>([]);
  const motion = useRef({ node: player.pos, progress: 1, from: new Vector3(), facing: 0 });

  useEffect(() => {
    const target = standingSpot(player.pos, slot, crowd);
    const { node } = motion.current;
    if (node === player.pos) {
      // Only the crowd changed: shuffle over.
      if (root.current && queue.current.length === 0) queue.current.push(shuffle(target));
      return;
    }
    queue.current.push(hopBetween(node, player.pos, target));
    motion.current.node = player.pos;
  }, [player.pos, slot, crowd]);

  useFrame(({ camera, clock }, rawDelta) => {
    const group = root.current;
    if (!group) return;
    const delta = Math.min(rawDelta, 0.05);
    const state = motion.current;
    const hop = queue.current[0];
    stride.current = 0;

    if (hop) {
      if (state.progress >= 1) {
        state.progress = 0;
        footfall.current = -1;
        state.from.copy(group.position);
        if (hop.turn) sfx.play("whee");
      }
      // Hurry when several steps are waiting.
      state.progress = Math.min(1, state.progress + (delta / hop.seconds) * Math.max(1, queue.current.length));
      const t = state.progress;
      if (hop.warp) {
        group.position.copy(t < 0.5 ? state.from : hop.to);
        group.scale.setScalar(Math.max(0.001, Math.abs(Math.cos(t * Math.PI))));
      } else {
        hop.path(group.position, state.from, hop.to, t);
        passenger.riding = hop.seconds > LONG && t < 1;
        if (passenger.riding) passenger.at.copy(group.position);
        const [dx, dz] = [hop.to.x - state.from.x, hop.to.z - state.from.z];
        if (Math.hypot(dx, dz) > 0.5) state.facing = Math.atan2(dx, dz);
        const falls = Math.ceil(hop.strides * t) - 1;
        if (falls > footfall.current) {
          footfall.current = falls;
          // Only a ladder takes more than one step, and its rungs are wood.
          sfx.play(hop.strides > 1 ? "step-wood" : footstep(player.pos));
        }
        stride.current = Math.sin(t * Math.PI * 2 * hop.strides);
        if (body.current && acting.current.t >= 1) body.current.rotation.x = -hop.lean * Math.sin(t * Math.PI);
      }
      const riding = t < 1 ? (hop.vehicle ?? null) : null;
      if (riding !== vehicle.current) {
        vehicle.current = riding;
        setRide(riding);
      }
      if (t >= 1) {
        group.scale.setScalar(1);
        if (hop.turn) group.rotation.set(0, state.facing, 0);
        queue.current.shift();
      }
    } else {
      // Turn back towards the camera when standing still.
      const towards = Math.atan2(camera.position.x - group.position.x, camera.position.z - group.position.z);
      const away = Math.atan2(Math.sin(towards - state.facing), Math.cos(towards - state.facing));
      state.facing += MathUtils.damp(0, away, 2, delta);
    }

    if (hop?.turn && state.progress < 1) hop.turn(group.quaternion, state.progress);
    else {
      const turn = Math.atan2(Math.sin(state.facing - group.rotation.y), Math.cos(state.facing - group.rotation.y));
      group.rotation.y += turn * Math.min(1, delta * 12);
    }

    if (acts && acts.id !== acting.current.id && !hop) acting.current = { id: acts.id, t: 0 };
    if (body.current && acts && acting.current.t < 1) {
      acting.current.t = Math.min(1, acting.current.t + delta / ACT_SECONDS[acts.act]);
      const { lean, hop: lift, spin, grow } = pose(acts.act, acting.current.t);
      body.current.rotation.set(lean, spin, 0);
      body.current.position.y = lift;
      body.current.scale.setScalar(grow);
    }
    if (ring.current) ring.current.rotation.z = clock.elapsedTime * 0.8;
  });

  const start = standingSpot(player.pos, slot, crowd);
  return (
    <group
      ref={root}
      dispose={null}
      onUpdate={(group) => void (group.userData.placed ??= group.position.copy(start) && true)}
    >
      {onInspect && (
        <mesh
          position={[0, 0.75, 0]}
          onClick={(event) => {
            event.stopPropagation();
            // The end of a drag is no click.
            if (event.delta < 6) onInspect();
          }}
          onPointerOver={() => void (document.body.style.cursor = "pointer")}
          onPointerOut={() => void (document.body.style.cursor = "")}
        >
          <cylinderGeometry args={[0.5, 0.5, 1.5, 8]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      )}
      {says && <Speech key={says.id} text={says.text} />}
      {badge && <Badge kind={badge} lift={says !== null} />}
      {nameTags && !says && !badge && <NameTag name={player.name} role={player.role} />}
      <group ref={body}>
        <Figure role={player.role} look={player.look} hat={player.hat} infected={infected} stride={stride} xray />
      </group>
      {player.role === "survivor" && !infected && night > 0.4 && <Torch night={Math.min(1, night)} />}
      {ride && <Ride vehicle={ride} />}
      {active && !ride && (
        <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
          <ringGeometry args={[0.6, 0.72, 6]} />
          <meshBasicMaterial
            color={player.role === "viral" ? "#6fe04f" : "#ffe27a"}
            transparent
            opacity={0.9}
            depthWrite={false}
          />
        </mesh>
      )}
    </group>
  );
}
