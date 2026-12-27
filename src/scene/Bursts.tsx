import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, useState } from "react";
import type { Group } from "three";
import { getNode, toWorld } from "../board/board";
import type { GameState, LogEntry } from "../engine";

const SPARKS = 16;
const SECONDS = 0.9;

const FIND_COLORS = { keycard: "#d8cf3a", item: "#e8e0d0", cure: "#7fe3ff" };

/** What flies off a piece when something happens to it. */
function colorOf(entry: LogEntry) {
  if (entry.type === "infect" || entry.type === "kill") return "#ff3b30";
  if (entry.type === "block") return "#ffe27a";
  if (entry.type === "skill" || entry.type === "sniff") return "#6fe04f";
  if (entry.type === "item" && entry.item === "cure") return "#7fe3ff";
  if (entry.type === "house" && entry.found !== "nothing") return FIND_COLORS[entry.found];
  return null;
}

interface BurstProps {
  at: [number, number, number];
  color: string;
}

function Burst({ at, color }: BurstProps) {
  const group = useRef<Group>(null);
  const age = useRef(0);
  const paths = useMemo(
    () =>
      Array.from({ length: SPARKS }, (_, i) => {
        const angle = (i / SPARKS) * Math.PI * 2;
        return {
          id: i,
          x: Math.cos(angle) * (0.8 + (i % 3) * 0.3),
          z: Math.sin(angle) * (0.8 + (i % 2) * 0.4),
          lift: 1.6 + (i % 4) * 0.35,
        };
      }),
    [],
  );

  useFrame((_, delta) => {
    if (!group.current || age.current >= 1) return;
    age.current = Math.min(1, age.current + delta / SECONDS);
    const t = age.current;
    group.current.visible = t < 1;
    group.current.children.forEach((spark, i) => {
      const { x, z, lift } = paths[i]!;
      spark.position.set(x * t, 0.7 + lift * t - 2.6 * t * t, z * t);
      spark.scale.setScalar(1 - t);
      spark.rotation.set(t * 9, t * 7 + i, 0);
    });
  });

  return (
    <group ref={group} position={at}>
      {paths.map(({ id }) => (
        <mesh key={id}>
          <tetrahedronGeometry args={[0.16]} />
          <meshBasicMaterial color={color} />
        </mesh>
      ))}
    </group>
  );
}

/** Sparks for bites, blocks, cures, finds and mutations. Older entries stay silent after a reload. */
export function Bursts({ state }: { state: GameState }) {
  const [since] = useState(() => state.log.at(-1)?.id ?? 0);
  const fresh = state.log.slice(-8).flatMap((entry) => {
    const color = entry.id > since ? colorOf(entry) : null;
    if (!color || !("player" in entry)) return [];
    const who = entry.type === "item" && entry.target ? entry.target : entry.player;
    return [{ id: entry.id, color, at: toWorld(getNode(state.players[who]!.pos)) }];
  });
  return fresh.map(({ id, color, at }) => <Burst key={id} color={color} at={at} />);
}
