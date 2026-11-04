import type { BufferGeometry, WebGLProgramParametersWithUniforms } from "three";
import { BackSide, DataTexture, MeshBasicMaterial, MeshToonMaterial, NearestFilter, RedFormat } from "three";

import { SWAY, wind } from "./wind";

/** Three flat bands of light: the cel shading the art bible asks for. */
export const bands = new DataTexture(new Uint8Array([70, 150, 255]), 3, 1, RedFormat);
bands.minFilter = NearestFilter;
bands.magFilter = NearestFilter;
bands.needsUpdate = true;

/** Lets the parts of a model that carry a `sway` bend in the wind. The rest has none and stands still. */
function bend(shader: WebGLProgramParametersWithUniforms) {
  shader.uniforms.wind = wind;
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", "#include <common>\nattribute float sway;\nuniform float wind;")
    .replace("#include <begin_vertex>", `#include <begin_vertex>\n${SWAY}`);
}

export const toon = new MeshToonMaterial({ vertexColors: true, gradientMap: bands });
toon.onBeforeCompile = bend;

/** Draws the back faces slightly larger in black, which reads as an ink line. */
export function inkMaterial(width: number, color = "#050407") {
  const material = new MeshBasicMaterial({ color, side: BackSide });
  material.onBeforeCompile = (shader) => {
    bend(shader);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec3 outline;")
      .replace(
        "#include <begin_vertex>",
        // The wobble keeps the line rough instead of perfectly even.
        `float rough = 0.75 + 0.45 * fract(sin(dot(position.xz, vec2(12.9898, 78.233))) * 43758.5453);
         vec3 transformed = position + outline * ${width.toFixed(4)} * rough;`,
      );
  };
  material.customProgramCacheKey = () => `ink-${width}`;
  return material;
}

export const ink = inkMaterial(0.045);
export const fineInk = inkMaterial(0.024);

interface InkedProps {
  geometry: BufferGeometry;
  fine?: boolean;
  castShadow?: boolean;
  receiveShadow?: boolean;
}

/** A model with its ink outline. */
export function Inked({ geometry, fine = false, castShadow = true, receiveShadow = true }: InkedProps) {
  return (
    <>
      <mesh geometry={geometry} material={toon} castShadow={castShadow} receiveShadow={receiveShadow} />
      <mesh geometry={geometry} material={fine ? fineInk : ink} />
    </>
  );
}
