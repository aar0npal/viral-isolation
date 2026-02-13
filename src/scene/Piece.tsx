import { useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import type { Group, Mesh } from "three";
import { MathUtils, Vector3 } from "three";
import type { NodeId } from "../board/board";
import { getNode, linksFrom, toWorld } from "../board/board";
import type { Player } from "../engine";
import type { Body } from "./people";
import { bodyFor, JOINTS } from "./people";
import { Inked } from "./toon";

interface Hop {
  to: Vector3;
  seconds: number;
  arc: number;
  /** Swaps, summons and shoves jump there instead of walking. */
  warp: boolean;
}

const HOP_SECONDS = 0.3;

function hopBetween(from: NodeId, to: NodeId, target: Vector3): Hop {
  const link = linksFrom(from).find((option) => option.to === to);
  if (!link) return { to: target, seconds: 0.5, arc: 0, warp: true };
  if (link.kind === "path" || link.kind === "gate") return { to: target, seconds: HOP_SECONDS, arc: 0.28, warp: false };
  const long = link.kind === "zipline" || link.kind === "tunnel";
  return {
    to: target,
    seconds: long ? 1.3 : 0.75,
    arc: link.kind === "cliff" ? 1.1 : 0.7,
    warp: link.kind === "tunnel",
  };
}

/** Pieces on one node stand in a small circle instead of inside each other. */
function standingSpot(node: NodeId, slot: number, crowd: number) {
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
}

export function Piece({ player, slot, crowd, active }: PieceProps) {
  const infected = player.role === "survivor" && player.infected;
  const body = bodyFor(player.role, player.look, infected);

  const root = useRef<Group>(null);
  const limbs = useRef<Partial<Record<keyof Body, Group | null>>>({});
  const ring = useRef<Mesh>(null);
  const queue = useRef<Hop[]>([]);
  const motion = useRef({ node: player.pos, progress: 1, from: new Vector3(), facing: 0 });

  useEffect(() => {
    const target = standingSpot(player.pos, slot, crowd);
    const { node } = motion.current;
    if (node === player.pos) {
      // Only the crowd changed: shuffle over.
      if (root.current && queue.current.length === 0)
        queue.current.push({ to: target, seconds: 0.2, arc: 0.05, warp: false });
      return;
    }
    queue.current.push(hopBetween(node, player.pos, target));
    motion.current.node = player.pos;
  }, [player.pos, slot, crowd]);

  useFrame(({ clock }, rawDelta) => {
    const group = root.current;
    if (!group) return;
    const delta = Math.min(rawDelta, 0.05);
    const time = clock.elapsedTime + player.look * 1.7;
    const state = motion.current;
    const hop = queue.current[0];
    let stride = 0;

    if (hop) {
      if (state.progress >= 1) {
        state.progress = 0;
        state.from.copy(group.position);
      }
      // Hurry when several steps are waiting.
      state.progress = Math.min(1, state.progress + (delta / hop.seconds) * Math.max(1, queue.current.length));
      const t = state.progress;
      if (hop.warp) {
        group.position.copy(t < 0.5 ? state.from : hop.to);
        group.scale.setScalar(Math.max(0.001, Math.abs(Math.cos(t * Math.PI))));
      } else {
        group.position.lerpVectors(state.from, hop.to, t);
        group.position.y += Math.sin(t * Math.PI) * hop.arc;
        const [dx, dz] = [hop.to.x - state.from.x, hop.to.z - state.from.z];
        if (Math.hypot(dx, dz) > 0.5) state.facing = Math.atan2(dx, dz);
        stride = Math.sin(t * Math.PI * 2);
      }
      if (t >= 1) {
        group.scale.setScalar(1);
        queue.current.shift();
      }
    } else {
      // Turn back towards the table when standing still.
      state.facing = MathUtils.damp(state.facing, 0, 2, delta);
    }

    const turn = Math.atan2(Math.sin(state.facing - group.rotation.y), Math.cos(state.facing - group.rotation.y));
    group.rotation.y += turn * Math.min(1, delta * 12);

    const undead = player.role === "viral" || infected;
    const breath = Math.sin(time * (undead ? 1.6 : 2.4));
    const { armLeft, armRight, legLeft, legRight, head, torso } = limbs.current;
    if (armLeft && armRight) {
      armLeft.rotation.set(undead ? -1.35 + breath * 0.1 : stride * 0.9, 0, undead ? 0.1 : -0.12 - breath * 0.03);
      armRight.rotation.set(undead ? -1.1 - breath * 0.14 : -stride * 0.9, 0, undead ? -0.1 : 0.12 + breath * 0.03);
    }
    if (legLeft && legRight) {
      legLeft.rotation.x = -stride * 0.8;
      legRight.rotation.x = stride * 0.8;
    }
    if (head)
      head.rotation.set(undead ? 0.12 : 0, Math.sin(time * 0.7) * 0.14, undead ? Math.sin(time * 0.9) * 0.16 : 0);
    if (torso) torso.scale.y = 1 + breath * 0.015;
    if (ring.current) ring.current.rotation.z = time * 0.8;
  });

  const start = standingSpot(player.pos, slot, crowd);
  const parts = Object.keys(JOINTS) as (keyof Body)[];
  return (
    <group
      ref={root}
      dispose={null}
      onUpdate={(group) => void (group.userData.placed ??= group.position.copy(start) && true)}
    >
      <group scale={player.role === "viral" ? 1.28 : 1.12}>
        {parts.map((part) => (
          <group
            key={part}
            position={JOINTS[part]}
            ref={(group) => {
              limbs.current[part] = group;
            }}
          >
            <Inked geometry={body[part]} fine />
          </group>
        ))}
      </group>
      {active && (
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
