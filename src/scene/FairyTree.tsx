import { useState } from "react";
import type { WebGLProgramParametersWithUniforms } from "three";
import { BufferAttribute, BufferGeometry, Color, PointsMaterial } from "three";
import { sfx } from "../audio/audio";
import { model } from "./kit";
import { once } from "./once";
import { onGround } from "./terrain";
import { Inked } from "./toon";
import { wind } from "./wind";

const AT = onGround(1052, 1292);
const LIGHTS = 72;
const TOP = 2.55;
/** Cones on top of each other. Each is this high. */
const TIER = 0.78;
const TIERS = [0.86, 0.68, 0.5, 0.3].map((radius, i) => ({ radius, foot: 0.3 + i * 0.5 }));
/** How far the branches reach at a height. */
const reachAt = (y: number) =>
  Math.max(...TIERS.map(({ radius, foot }) => (y < foot ? 0 : radius * (1 - (y - foot) / TIER))));
const BULBS = ["#ffd97a", "#ff6a5e", "#7ac8ff", "#6fe04f"];

const buildTree = once(() =>
  model((kit) => {
    kit.tube(0.1, 0.14, 0.4, "#5a4031", { at: [0, 0.18, 0] });
    TIERS.forEach(({ radius, foot }, i) => {
      const at = [0, foot + TIER / 2, 0] as const;
      kit.cone(radius, TIER, i % 2 ? "#2b6147" : "#24533d", { at, turn: [0, i, 0] }, 9);
      // Snow along the lower edge.
      kit.tube(radius * 0.9, radius * 1.03, 0.08, "#e6edf6", { at: [0, foot + 0.02, 0], turn: [0, i, 0] }, 9);
    });
    for (const turn of [0, Math.PI / 4]) kit.box(0.2, 0.2, 0.06, "#ffd23f", { at: [0, TOP, 0], turn: [0, 0, turn] });
    kit.tube(0.3, 0.26, 0.2, "#8f2f2a", { at: [0, 0.08, 0] }, 8);
  }),
);

/** A string of lights that winds down the tree from the star. */
const buildLights = once(() => {
  const [places, colors, phases]: number[][] = [[], [], []];
  for (let i = 0; i < LIGHTS; i++) {
    const down = Math.sqrt((i + 0.5) / LIGHTS);
    const turn = i * 0.62;
    const y = TOP - 0.22 - down * 1.9;
    const reach = reachAt(y) + 0.05;
    places!.push(Math.cos(turn) * reach, y, Math.sin(turn) * reach);
    colors!.push(...new Color(BULBS[i % BULBS.length]).toArray());
    phases!.push(i);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(places!), 3));
  geometry.setAttribute("color", new BufferAttribute(new Float32Array(colors!), 3));
  geometry.setAttribute("phase", new BufferAttribute(new Float32Array(phases!), 1));
  return geometry;
});

/** How the lights take turns. A tap goes on to the next. */
const RHYTHMS = [
  "0.65 + 0.35 * sin(wind * 2.2 + phase * 2.4)",
  "step(0.0, sin(wind * 3.0 - phase * 0.35)) * 0.8 + 0.25",
  "step(0.5, fract(wind * 0.8 + mod(phase, 4.0) * 0.25)) * 0.8 + 0.2",
];

const rhythm = { value: 0 };
const bulbs = new PointsMaterial({ size: 0.27, vertexColors: true, transparent: true, depthWrite: false });
bulbs.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
  Object.assign(shader.uniforms, { wind, rhythm });
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", "#include <common>\nuniform float wind;\nuniform int rhythm;\nattribute float phase;")
    .replace(
      "gl_PointSize = size;",
      `gl_PointSize = size * (rhythm == 0 ? ${RHYTHMS[0]} : rhythm == 1 ? ${RHYTHMS[1]} : ${RHYTHMS[2]});`,
    );
  // Round, with a bright heart.
  shader.fragmentShader = shader.fragmentShader.replace(
    "#include <color_fragment>",
    `#include <color_fragment>
     float edge = length(gl_PointCoord - 0.5) * 2.0;
     diffuseColor.a *= 1.0 - smoothstep(0.55, 1.0, edge);
     diffuseColor.rgb = mix(vec3(1.0), diffuseColor.rgb, smoothstep(0.0, 0.35, edge));`,
  );
};

/** The village puts up a tree in December. Tap it and the lights change their rhythm. */
export function FairyTree() {
  const [next] = useState(() => () => {
    rhythm.value = (rhythm.value + 1) % RHYTHMS.length;
    sfx.play("plink");
  });
  return (
    <group
      position={AT}
      dispose={null}
      onClick={(event) => {
        event.stopPropagation();
        next();
      }}
    >
      <Inked geometry={buildTree()} />
      <points geometry={buildLights()} material={bulbs} />
    </group>
  );
}
