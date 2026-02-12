import type { BufferGeometry } from "three";
import { BackSide, DataTexture, MeshBasicMaterial, MeshToonMaterial, NearestFilter, RedFormat } from "three";

/** Three flat bands of light: the cel shading the art bible asks for. */
export const bands = new DataTexture(new Uint8Array([70, 150, 255]), 3, 1, RedFormat);
bands.minFilter = NearestFilter;
bands.magFilter = NearestFilter;
bands.needsUpdate = true;

export const toon = new MeshToonMaterial({ vertexColors: true, gradientMap: bands });

/** Draws the back faces slightly larger in black, which reads as an ink line. */
export function inkMaterial(width: number, color = "#050407") {
  const material = new MeshBasicMaterial({ color, side: BackSide });
  material.onBeforeCompile = (shader) => {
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
