import { useTexture } from "@react-three/drei";
import type { WebGLProgramParametersWithUniforms } from "three";
import { SRGBColorSpace } from "three";
import { buildTerrain } from "./terrain";
import { bands } from "./toon";
import { wind } from "./wind";

/** Clouds pass over the painted board on the graphics card, as one soft shadow that drifts with the wind. */
function weather(shader: WebGLProgramParametersWithUniforms) {
  shader.uniforms.wind = wind;
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", "#include <common>\nvarying vec2 spot;")
    .replace("#include <begin_vertex>", "#include <begin_vertex>\nspot = position.xz;");
  shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `#include <common>\n${SKY}`).replace(
    "#include <map_fragment>",
    `#include <map_fragment>
       float cloud = smoothstep(0.5, 0.62, patches(spot * 0.13 - vec2(wind * 0.055, wind * 0.02)));
       diffuseColor.rgb *= 1.0 - cloud * 0.24;`,
  );
}

const SKY = /* glsl */ `
  varying vec2 spot;
  uniform float wind;
  float grain(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float patches(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(grain(i), grain(i + vec2(1, 0)), f.x), mix(grain(i + vec2(0, 1)), grain(i + vec2(1, 1)), f.x), f.y);
  }
`;

/** The painted board, with its weather. */
export function Ground() {
  const map = useTexture("/board.webp", (texture) => {
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 8;
  });
  return (
    <mesh geometry={buildTerrain()} receiveShadow>
      <meshToonMaterial map={map} gradientMap={bands} onBeforeCompile={weather} />
    </mesh>
  );
}
