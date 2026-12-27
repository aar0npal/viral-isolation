import type { BufferGeometry, Material } from "three";
import { AlwaysStencilFunc, GreaterDepth, GreaterStencilFunc, MeshBasicMaterial, ReplaceStencilOp } from "three";
import { inkMaterial, toonMaterial } from "./toon";

/**
 * Shows people through whatever hides them, as an outline with a faint filling.
 *
 * Each pixel remembers what drew it, and a higher number wins. So nobody shines through their own arms or through a
 * friend, limbs that overlap fill only once, and the outline goes around the whole person.
 */
const EDGE = 1;
const FILLING = 2;
const IN_SIGHT = 3;

/** People come after the village, or a tree drawn later would cover pixels they have already claimed. */
export const PEOPLE_ORDER = 1;
/** Before anything else that is see-through. */
const HIDDEN_ORDER = -2;

/** Whatever stands less than this in front of somebody hides nothing: the ground at their feet, a fence, a step. */
const NEAR = 0.45;

function remember<T extends Material>(material: T, what: number): T {
  material.stencilWrite = true;
  material.stencilRef = what;
  material.stencilFunc = what === IN_SIGHT ? AlwaysStencilFunc : GreaterStencilFunc;
  material.stencilZPass = ReplaceStencilOp;
  return material;
}

/** The materials of somebody in plain sight. */
export const personToon = remember(toonMaterial(), IN_SIGHT);
export const personInk = remember(inkMaterial(0.024), IN_SIGHT);

/** Draws only where something else is in front. */
function behind(material: MeshBasicMaterial, what: number, opacity: number) {
  const { onBeforeCompile } = material;
  material.onBeforeCompile = (shader, renderer) => {
    onBeforeCompile.call(material, shader, renderer);
    // Closer along the line of sight, so the picture stays the same and only the depth changes.
    shader.vertexShader = shader.vertexShader.replace(
      "#include <project_vertex>",
      `#include <project_vertex>
       mvPosition.xyz *= 1.0 - ${NEAR} / length(mvPosition.xyz);
       gl_Position = projectionMatrix * mvPosition;`,
    );
  };
  material.customProgramCacheKey = () => `behind-${what}`;
  Object.assign(material, { depthFunc: GreaterDepth, depthWrite: false, transparent: true, opacity, fog: false });
  return remember(material, what);
}

const shades = (color: string) => ({
  filling: behind(new MeshBasicMaterial({ color }), FILLING, 0.28),
  edge: behind(inkMaterial(0.05, color), EDGE, 0.95),
});
const SHADES = { living: shades("#ffe9a0"), undead: shades("#7dff57") };
export type Kind = keyof typeof SHADES;

/** What still shows of a part of somebody behind a house. */
export const Hidden = ({ geometry, kind }: { geometry: BufferGeometry; kind: Kind }) => (
  <>
    <mesh geometry={geometry} material={SHADES[kind].filling} renderOrder={HIDDEN_ORDER} />
    <mesh geometry={geometry} material={SHADES[kind].edge} renderOrder={HIDDEN_ORDER + 1} />
  </>
);
