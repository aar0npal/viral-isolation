import { useTexture } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect } from "react";
import type { WebGLProgramParametersWithUniforms } from "three";
import { MathUtils, SRGBColorSpace } from "three";
import { buildTerrain } from "./terrain";
import { bands } from "./toon";
import { snow, wetness, wind } from "./wind";

/** Clouds pass over the painted board on the graphics card, as one soft shadow that drifts with the wind. */
export function weather(shader: WebGLProgramParametersWithUniforms) {
  shader.uniforms.wind = wind;
  shader.uniforms.wetness = wetness;
  shader.uniforms.snow = snow;
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", "#include <common>\nvarying vec2 spot;")
    .replace("#include <begin_vertex>", "#include <begin_vertex>\nspot = position.xz;");
  shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `#include <common>\n${SKY}`).replace(
    "#include <map_fragment>",
    `#include <map_fragment>
       float cloud = smoothstep(0.5, 0.62, patches(spot * 0.13 - vec2(wind * 0.055, wind * 0.02)));
       diffuseColor.rgb *= 1.0 - cloud * 0.24;
       // Snow lies in drifts, and leaves the paths showing.
       float drift = smoothstep(0.38, 0.6, patches(spot * 0.5) * 0.65 + patches(spot * 1.9) * 0.35);
       diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.7, 0.82), drift * snow * 0.5);
       // Mud darkens. Puddles collect in the same hollows every time, and shrink as they dry.
       float hollow = patches(spot * 0.75) * 0.7 + patches(spot * 2.3) * 0.3;
       float puddle = step(0.94 - wetness * 0.25, hollow);
       float rim = step(0.92 - wetness * 0.25, hollow) - puddle;
       diffuseColor.rgb *= 1.0 - wetness * 0.1 - rim * 0.4 * wetness;
       diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.1, 0.19, 0.26), puddle * 0.75 * smoothstep(0.0, 0.2, wetness));`,
  );
}

const SKY = /* glsl */ `
  varying vec2 spot;
  uniform float wind;
  uniform float wetness;
  uniform float snow;
  float grain(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float patches(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(grain(i), grain(i + vec2(1, 0)), f.x), mix(grain(i + vec2(0, 1)), grain(i + vec2(1, 1)), f.x), f.y);
  }
`;

/** Seconds until the ground soaks, and until it is dry again. */
const SOAK = 3;
const DRY = 25;

/** Wets the ground while it rains. Puddles stay a while after the last drop. */
export function Puddles({ rain }: { rain: boolean }) {
  useFrame((_, delta) => {
    wetness.value = MathUtils.clamp(wetness.value + (rain ? delta / SOAK : -delta / DRY), 0, 1);
  });
  // The menu shows the same ground, and it is always dry.
  useEffect(() => () => void (wetness.value = 0), []);
  return null;
}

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
