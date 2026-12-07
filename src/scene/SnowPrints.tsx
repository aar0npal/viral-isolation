import { useEffect, useRef } from "react";
import type { InstancedMesh } from "three";
import type { NodeId } from "../board/board";
import type { Player } from "../engine";
import { DECKS } from "./footing";
import { footprints } from "./Trail";
import { snow } from "./wind";

/** Older prints make room for new ones, as if snow had filled them. */
const MOST = 240;
/** Lower than the prints of the turn itself, which lie on top. */
const SINK = 0.045;

/** Everybody leaves tracks in the snow, so you can see who passed here. */
export function SnowPrints({ players }: { players: readonly Player[] }) {
  const mesh = useRef<InstancedMesh>(null);
  const seen = useRef(new Map<string, NodeId>());
  const made = useRef(0);

  useEffect(() => {
    for (const { id, pos } of players) {
      const before = seen.current.get(id);
      seen.current.set(id, pos);
      if (!mesh.current || !before || before === pos || snow.value === 0) continue;
      if (DECKS.has(before) || DECKS.has(pos)) continue;
      for (const print of footprints([before, pos], 0)) {
        print.elements[13]! -= SINK;
        mesh.current.setMatrixAt(made.current % MOST, print);
        made.current++;
      }
      mesh.current.count = Math.min(made.current, MOST);
      mesh.current.instanceMatrix.needsUpdate = true;
    }
  }, [players]);

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, MOST]} count={0} frustumCulled={false}>
      <sphereGeometry args={[1, 8, 6]} />
      <meshBasicMaterial color="#4c5a78" transparent opacity={0.55} depthWrite={false} />
    </instancedMesh>
  );
}
