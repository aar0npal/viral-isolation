import type { ThreeEvent } from "@react-three/fiber";
import { useLayoutEffect, useRef } from "react";
import type { InstancedMesh } from "three";
import { CylinderGeometry, MeshBasicMaterial, Object3D } from "three";
import type { MapId, NodeId } from "../board/board";
import { MAPS, toWorld } from "../board/board";

const spot = new CylinderGeometry(0.7, 0.7, 0.5, 8);
const plain = new MeshBasicMaterial();
/** Further than this is a drag of the camera. */
const TAP = 10;

/** Feels for taps on nodes that nobody may pick. It draws nothing, and anything else under the finger goes first. */
export function Forbidden({ map, onTap }: { map: MapId; onTap: (node: NodeId) => void }) {
  const ref = useRef<InstancedMesh>(null);
  const { nodes } = MAPS[map];
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const place = new Object3D();
    for (const [i, node] of nodes.entries()) {
      const isHouse = node.kind === "house";
      const [x, y, z] = toWorld(node);
      place.position.set(x, y + (isHouse ? 0.9 : 0.2), z);
      place.scale.set(1, isHouse ? 3.6 : 1, 1);
      place.updateMatrix();
      mesh.setMatrixAt(i, place.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [nodes]);
  return (
    <instancedMesh
      ref={ref}
      args={[spot, plain, nodes.length]}
      visible={false}
      onClick={(event: ThreeEvent<MouseEvent>) => {
        if (event.delta > TAP || event.intersections.some((hit) => hit.eventObject !== event.eventObject)) return;
        event.stopPropagation();
        const node = nodes[event.instanceId ?? -1];
        if (node) onTap(node.id);
      }}
    />
  );
}
