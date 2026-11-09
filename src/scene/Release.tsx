import { useThree } from "@react-three/fiber";
import { useLayoutEffect } from "react";
import type { Material, Object3D } from "three";
import { Mesh, Points, Sprite, Texture } from "three";

/**
 * Put this first in every canvas. Models and materials outlive the canvas, and each one remembers
 * the renderer that drew it. Without this, every visit to the village keeps a dead renderer alive.
 */
export function Release() {
  const scene = useThree((state) => state.scene);
  useLayoutEffect(() => () => scene.traverse(release), [scene]);
  return null;
}

function release(object: Object3D) {
  if (!(object instanceof Mesh || object instanceof Points || object instanceof Sprite)) return;
  object.geometry.dispose();
  for (const material of [object.material].flat() as Material[]) {
    for (const value of Object.values(material)) if (value instanceof Texture) value.dispose();
    material.dispose();
  }
}
