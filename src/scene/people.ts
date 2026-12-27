import type { BufferGeometry } from "three";
import { Color } from "three";
import type { Kit } from "./kit";
import { model } from "./kit";

/** Each body part is its own mesh so it can swing on its joint. */
export interface Body {
  torso: BufferGeometry;
  head: BufferGeometry;
  armLeft: BufferGeometry;
  armRight: BufferGeometry;
  legLeft: BufferGeometry;
  legRight: BufferGeometry;
}

export const JOINTS = {
  torso: [0, 0.34, 0],
  head: [0, 0.68, 0],
  armLeft: [-0.23, 0.62, 0],
  armRight: [0.23, 0.62, 0],
  legLeft: [-0.1, 0.34, 0],
  legRight: [0.1, 0.34, 0],
} as const satisfies Record<keyof Body, readonly [number, number, number]>;

// Skin, shirt, sleeves, trousers, shoes brows and hair in portrait order.
const colors = [
  ["student", "#d8a98c", "#cfcbd8", "#cfcbd8", "#33344a", "#241f22", "#5d4a45", "#896b66"],
  ["prefect", "#d9ae90", "#d5d1de", "#d5d1de", "#3a3f55", "#241f22", "#7a6326", "#e5bf57"],
  ["militiaman", "#b9805f", "#3f7a45", "#3f7a45", "#2b2f35", "#4a3527", "#d5d0c8", "#b5b6c9"],
  ["elder", "#c99a80", "#4d3a58", "#5c4469", "#3a2c44", "#2b2226", "#3a3035", "#d0d3e0"],
  ["brawler", "#c08d72", "#a83a2c", "#c08d72", "#2f3038", "#1f1a1c", "#2c1f22", "#432b37"],
  ["runner", "#8a5a41", "#1f4f9c", "#1f4f9c", "#4a4038", "#c9c4ba", "#1f1512", "#432b25"],
  ["florist", "#dcae8c", "#75922c", "#8aa836", "#3d4a6b", "#d8cfc0", "#5a3518", "#864922"],
  ["professor", "#7a5138", "#d9d9de", "#d9d9de", "#2c2c33", "#1f1a1c", "#cfd2d8", "#e0e3ef"],
  ["subject", "#4f7f56", "#4f7f56", "#4f7f56", "#5a3330", "#3f6a47", "#24402c", "#a3a59e"],
  ["scientist", "#58904a", "#b9c0c6", "#b9c0c6", "#3d5c38", "#3f6a47", "#24402c", ""],
  ["butcher", "#6d8a4c", "#6b2b2b", "#6b2b2b", "#2e3038", "#1f1c20", "#2b2016", ""],
  ["bride", "#7fa27c", "#e4dfe6", "#e4dfe6", "#d5cfd8", "#b9b2be", "#4a3a4a", "#392838"],
  ["postman", "#5f8f7c", "#2f4f86", "#2f4f86", "#27324f", "#1c1a20", "#33424a", ""],
] as const;
const sides = [-1, 1];
const white = "#fff4de",
  ink = "#241923",
  red = "#ba2637",
  gold = "#f5bf45";
type Person = (typeof colors)[number][0];

function oval(
  k: Kit,
  c: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  tilt = 0,
  detail = 0,
) {
  k.ball(1, c, { at: [x, y, z], size: [w, h, d], turn: [0, 0, tilt] }, detail);
}

function face(k: Kit, id: Person, skin: string, brow: string, sick: boolean) {
  k.profile(
    skin,
    [
      [0.045, 0.105, 0.12, 0.035],
      [0.09, 0.194, 0.19, 0.03],
      [0.174, 0.266, 0.245, 0.018],
      [0.31, 0.28, 0.256, 0.005],
      [0.42, 0.257, 0.225],
      [0.53, 0.18, 0.16],
      [0.569, 0.1, 0.095],
    ],
    16,
  );
  const stern = ["militiaman", "elder", "brawler", "professor"].includes(id);
  for (const s of sides) {
    oval(k, skin, s * 0.274, 0.218, 0, 0.058, 0.078, 0.05);
    k.ink(0.12, () => {
      const x = 0.108 * s;
      if (sick) oval(k, "#a42424", x - 0.004, 0.233, 0.271, 0.011, 0.017, 0.006);
      oval(k, sick ? "#3f3037" : ink, x, 0.234, 0.24, sick ? 0.061 : 0.038, sick ? 0.071 : 0.049, 0.021, 0, 1);
      if (!sick) {
        oval(k, white, x - 0.008, 0.25, 0.26, 0.01, 0.012, 0.005);
        oval(k, "#c46d67", s * 0.161, 0.178, 0.211, 0.036, 0.014, 0.01);
      }
      k.beam(
        [s * 0.055, 0.302, 0.26],
        [s * 0.162, 0.305 + (sick ? 0.046 : stern ? 0.03 : -0.014), 0.212],
        stern ? 0.021 : 0.015,
        brow,
        6,
        0.52,
      );
      if (!sick)
        k.beam([0, 0.127, 0.248], [0.054 * s, 0.127 + (stern ? 0.009 : 0.023), 0.249], 0.011, "#572e32", 6, 0.72);
    });
  }
  k.ink(0.18, () => {
    oval(k, skin, 0, 0.186, 0.258, 0.029, 0.023, 0.023);
    if (sick) {
      oval(k, "#451a25", 0, 0.127, 0.244, 0.083, 0.042, 0.022, 0, 1);
      for (const x of [-0.042, 0.012, 0.037]) k.box(0.021, 0.023, 0.012, white, { at: [x, 0.147, 0.264] });
    }
    if (id === "subject") {
      for (const s of sides) k.beam([s * 0.16, 0.309, 0.209], [s * 0.2, 0.276, 0.191], 0.015, red);
    }
    if (id === "brawler") {
      k.box(0.135, 0.048, 0.024, "#ffdda9", { at: [0.122, 0.349, 0.254], turn: [0, 0.5, 0.32] });
      for (const x of [-0.16, -0.135]) k.beam([x, 0.155, 0.218], [x + 0.025, 0.188, 0.235], 0.007, ink);
    }
    if (id === "scientist" || id === "professor") {
      for (const y of [0.36, 0.39])
        k.beam([-0.083, y, 0.238], [0.068, y + 0.007, 0.239], 0.007, id === "scientist" ? "#37592d" : "#53392c");
    }
    if (["subject", "scientist", "butcher", "bride"].includes(id)) {
      for (const [x, y, z] of [
        [-0.17, 0.37, 0.187],
        [-0.127, 0.398, 0.207],
        [0.112, 0.484, 0.17],
        [0.18, 0.163, 0.196],
      ] as const)
        oval(k, red, x, y, z, 0.031, 0.04, 0.017, -0.4);
    }
  });
}

function style(k: Kit, id: Person, covered: boolean, c: string) {
  if (id === "postman") {
    if (!covered) {
      k.profile("#35588d", [
        [0.375, 0.302, 0.291],
        [0.49, 0.362, 0.334],
        [0.568, 0.32, 0.299],
        [0.617, 0.212, 0.206],
      ]);
      k.tube(0.305, 0.31, 0.056, "#1c304e", { at: [0, 0.39, 0] }, 16);
      oval(k, "#17243f", 0, 0.37, 0.261, 0.244, 0.023, 0.14, 0, 1);
      k.box(0.112, 0.085, 0.03, gold, { at: [0, 0.493, 0.336] });
    }
    return;
  }
  if (!c && id !== "butcher") return;
  const long = id === "florist" || id === "bride";
  if (c && id !== "elder") {
    k.profile(c, [
      [long ? -0.12 : 0.1, long ? 0.304 : 0.2, long ? 0.164 : 0.165, -0.143],
      [0.25, 0.302, 0.211, -0.096],
      [0.4, 0.316, 0.282, -0.036],
      [0.505, 0.28, 0.253, -0.031],
      [0.588, 0.176, 0.18, -0.02],
      [0.61, 0.075, 0.09],
    ]);
  }
  k.ink(0.5, () => {
    if (["student", "prefect", "militiaman", "florist", "subject", "bride"].includes(id)) {
      for (const s of sides) {
        const part = id === "florist" ? -0.12 : id === "prefect" ? 0.08 : 0;
        const end = id === "subject" ? 0.276 : id === "prefect" && s === 1 ? 0.283 : 0.327;
        k.profile(
          c,
          [
            [end, 0.018, 0.03, 0.213, s * 0.205],
            [0.39, 0.099, 0.064, 0.217, s * 0.154],
            [0.486, 0.144, 0.099, 0.174, s * 0.113 + part * 0.45],
            [0.56, 0.107, 0.077, 0.122, s * 0.071 + part * 0.68],
            [0.598, 0.042, 0.04, 0.05, part],
          ],
          8,
        );
        if (long) oval(k, c, s * 0.264, 0.144, 0.083, 0.075, 0.208, 0.081, s * 0.11, 1);
        if (id === "student") {
          for (let i = 0; i < 4; i++)
            oval(k, c, s * (0.31 + (i % 2) * 0.028), 0.179 - i * 0.064, -0.028, 0.071, 0.066, 0.067, s * 0.4);
          k.box(0.113, 0.044, 0.094, red, { at: [0.328 * s, -0.039, -0.028] });
          k.cone(0.055, 0.097, c, { at: [0.328 * s, -0.093, -0.028] });
        }
      }
      if (id === "prefect" || id === "florist" || id === "subject")
        oval(
          k,
          c,
          id === "florist" ? 0.095 : 0.021,
          0.422,
          0.246,
          id === "subject" ? 0.041 : 0.086,
          0.154,
          0.058,
          id === "prefect" ? -0.69 : 0.63,
          1,
        );
      if (long)
        for (let i = -2; i <= 2; i++)
          oval(
            k,
            id === "bride" ? "#f5ecff" : c,
            i * 0.124,
            id === "bride" ? 0.042 : 0.089,
            (id === "bride" ? -0.315 : -0.259) + 0.014 * i * i,
            0.087,
            id === "bride" ? 0.254 : 0.229,
            0.07,
            -i * 0.07,
            1,
          );
      if (id === "bride") {
        k.profile("#f8efff", [
          [-0.203, 0.373, 0.118, -0.24],
          [0.28, 0.343, 0.207, -0.166],
          [0.508, 0.298, 0.205, -0.106],
          [0.626, 0.14, 0.113, -0.05],
        ]);
        for (let i = -2; i <= 2; i++)
          oval(k, i % 2 ? "#fe8a95" : red, i * 0.092, 0.557 - i * i * 0.014, 0.172 - i * i * 0.009, 0.064, 0.06, 0.063);
      }
    }
    if (id === "brawler" || id === "runner") {
      if (id === "runner") oval(k, c, 0.035, 0.563, 0.101, 0.096, 0.12, 0.096, -0.59, 1);
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        oval(
          k,
          c,
          (id === "brawler" ? 0.235 : 0.191) * Math.sin(a),
          (id === "brawler" ? 0.478 : 0.425) + 0.021 * (i % 2),
          0.2 * Math.cos(a) - 0.023,
          0.105,
          0.116,
          0.103,
          a,
        );
      }
      for (let i = -1; i <= 1; i++)
        oval(k, c, 0.144 * i, (id === "brawler" ? 0.568 : 0.535) - 0.027 * i * i, 0.026, 0.136, 0.105, 0.142, 0.35);
    }
    if (id === "professor") {
      for (let i = -2; i <= 2; i++)
        k.beam(
          [i * 0.089, 0.392, 0.185 - Math.abs(i) * 0.045],
          [i * 0.17, 0.739 - 0.049 * Math.abs(i), -0.028],
          0.104,
          c,
          6,
          0.06,
        );
    }
    for (const s of sides) {
      if (id === "elder" || id === "professor") oval(k, c, s * 0.26, 0.31, -0.036, 0.077, 0.135, 0.132, -s * 0.19, 1);
      if (id === "militiaman" || id === "elder" || id === "professor" || id === "butcher") {
        const beard = id === "butcher" ? "#372418" : id === "militiaman" ? "#685044" : "#e1e2ea";
        oval(k, beard, 0.074 * s, 0.15, 0.25, 0.092, 0.037, 0.038, -s * 0.24, 1);
        if (id === "butcher") oval(k, beard, s * 0.133, 0.098, 0.221, 0.031, 0.076, 0.036);
        else {
          k.beam([s * 0.219, 0.188, 0.154], [s * 0.115, 0.053, 0.167], 0.04, beard, 6, 1.65);
          oval(k, beard, s * 0.05, 0.061, 0.191, 0.108, 0.069, 0.069, s * 0.2);
        }
      }
    }
  });
}

function clothes(k: Kit, id: Person, top: string, legs: string) {
  const coat = id === "professor" || id === "scientist";
  const hem = id === "bride" ? -0.233 : id === "elder" ? -0.175 : coat || id === "student" ? -0.096 : 0;
  k.profile(top, [
    [0.003, 0.193, 0.14],
    [0.116, 0.16, 0.122],
    [0.255, 0.211, 0.146],
    [0.305, 0.173, 0.119],
    [0.339, 0.087, 0.093],
  ]);
  if (hem < 0)
    k.profile(
      id === "student" ? legs : top,
      [
        [hem, id === "bride" ? 0.338 : 0.247, id === "bride" ? 0.269 : 0.187],
        [0.115, 0.169, 0.133],
      ],
      16,
    );
  k.ink(0.36, () => {
    if (id === "student" || id === "prefect" || coat) {
      if (coat) k.box(0.116, 0.34, 0.049, id === "professor" ? ink : "#702832", { at: [0, 0.161, 0.125] });
      for (const s of sides)
        k.beam([s * 0.099, 0.326, 0.085], [s * 0.034, coat ? 0.125 : 0.232, 0.155], 0.061, white, 4, 0.47);
      if (id !== "scientist") {
        const tie = id === "student" ? "#344470" : id === "prefect" ? gold : red;
        k.profile(
          tie,
          [
            [0.046, 0.009, 0.009, 0.157],
            [0.084, 0.052, 0.019, 0.157],
            [0.23, 0.021, 0.016, 0.157],
            [0.27, 0.041, 0.021, 0.157],
          ],
          6,
        );
      }
    }
    if (coat) {
      k.box(0.075, 0.073, 0.025, "#b0b3c8", { at: [0.129, 0.158, 0.112] });
      k.box(0.018, 0.054, 0.017, id === "professor" ? red : "#46cbb6", { at: [0.137, 0.202, 0.117] });
    }
    if (id === "student" || id === "brawler") {
      for (const s of sides)
        k.box(0.044, 0.314, 0.26, id === "student" ? "#624130" : legs, {
          at: [s * 0.126, 0.168, 0],
          turn: [0, 0, -s * 0.126],
        });
      if (id === "student") {
        k.box(0.342, 0.301, 0.144, "#784932", { at: [0, 0.137, -0.181] });
        k.box(0.36, 0.122, 0.058, "#ab7045", { at: [0, 0.214, -0.244] });
        k.box(0.06, 0.069, 0.025, gold, { at: [0, 0.161, -0.28] });
      } else k.box(0.271, 0.154, 0.039, legs, { at: [0, 0.083, 0.133] });
    }
    if (id === "militiaman" || id === "postman") {
      k.box(0.064, 0.43, 0.291, id === "militiaman" ? "#26452c" : "#845332", {
        at: [0, 0.163, 0],
        turn: [0, 0, -0.787],
      });
      if (id === "militiaman") k.tube(0.186, 0.2, 0.066, ink, { at: [0, 0.046, 0], size: [1, 1, 0.8] }, 12);
      else {
        k.box(0.21, 0.183, 0.129, "#885032", { at: [-0.194, 0.009, 0.107] });
        k.box(0.225, 0.09, 0.039, "#b17041", { at: [-0.194, 0.05, 0.175] });
        k.box(0.145, 0.103, 0.028, white, { at: [-0.193, 0.124, 0.148], turn: [0, 0, 0.19] });
      }
      for (const y of id === "militiaman" ? [0.046] : [0.088, 0.194, 0.27])
        oval(k, gold, 0, y, 0.163, 0.028, 0.029, 0.017);
    }
    if (id === "elder" || id === "bride") {
      const sash = id === "elder" ? "#a4376c" : "#d95c72";
      k.tube(0.177, 0.187, 0.049, sash, { at: [0, 0.095, 0], size: [1, 1, 0.82] }, 12);
      if (id === "elder") {
        k.tube(0.239, 0.2, 0.094, "#624776", { at: [0, 0.264, 0], size: [1, 1, 0.82] }, 12);
        oval(k, gold, 0, 0.224, 0.18, 0.044, 0.053, 0.024);
      }
    }
    if (id === "runner") {
      k.box(0.146, 0.32, 0.045, "#cbb887", { at: [0, 0.16, 0.13] });
      oval(k, "#193e77", 0, 0.258, -0.111, 0.222, 0.123, 0.132, 0, 1);
      for (const s of sides) k.beam([s * 0.09, 0.3, 0.135], [s * 0.09, 0.177, 0.16], 0.012, white);
    }
    if (id === "florist" || id === "butcher") {
      const apron = id === "florist" ? "#a3b93e" : "#eee2c8";
      k.profile(
        apron,
        [
          [-0.087, 0.18, 0.029, 0.152],
          [0.11, 0.148, 0.027, 0.137],
          [0.265, 0.117, 0.024, 0.128],
        ],
        8,
      );
      for (const s of sides) k.beam([s * 0.093, 0.248, 0.131], [s * 0.136, 0.31, 0.016], 0.024, apron);
      if (id === "florist") {
        for (let i = 0; i < 5; i++)
          oval(k, white, 0.044 * Math.sin(i * 1.257), 0.106 + 0.044 * Math.cos(i * 1.257), 0.17, 0.026, 0.026, 0.012);
        oval(k, gold, 0, 0.106, 0.175, 0.026, 0.026, 0.018);
      }
    }
    if (id === "subject")
      for (const s of sides)
        for (let i = 0; i < 3; i++)
          k.beam([s * 0.024, 0.145 + i * 0.046, 0.146], [s * 0.131, 0.123 + i * 0.046, 0.084], 0.015, "#2d523c");
    if (["subject", "scientist", "butcher", "bride"].includes(id)) {
      for (let i = 0; i < 3; i++)
        oval(
          k,
          "#942932",
          0.051 - i * 0.028,
          0.089 + i * 0.024,
          id === "butcher" ? 0.181 : 0.142,
          0.042 - i * 0.008,
          0.081 - i * 0.018,
          0.02,
          -0.3,
        );
    }
  });
}
const cache = new Map<string, Body>();
export function bodyFor(role: "survivor" | "viral", look: number, infected = false, hat?: string): Body {
  const index = role === "viral" ? 9 + ((look - 1) % 5) : 1 + ((look - 1) % 8);
  const covered = !!hat && !["halo", "sunrise", "ears", "horns"].includes(hat);
  const key = `${index}-${infected}-${covered}`;
  const old = cache.get(key);
  if (old) return old;
  const [id, skin, top, sleeve, legs, shoes, brow, hair] = colors[index - 1]!;
  const sick = role === "viral" || infected;
  const paint = infected
    ? (color: Color) => {
        if (color.getHex() === 0xff3333) return color;
        const grey = color.r * 0.3 + color.g * 0.59 + color.b * 0.11;
        return color.lerp(new Color(grey * 0.69, grey, grey * 0.77), 0.87);
      }
    : undefined;
  const arm = (s: number) =>
    model((k) => {
      const short = ["militiaman", "brawler", "florist", "subject", "butcher", "bride"].includes(id);
      k.profile(
        sleeve,
        [
          [short ? -0.109 : -0.209, 0.071, 0.07, 0.013],
          [-0.053, 0.089, 0.087],
          [0.018, id === "scientist" ? 0.114 : 0.084, 0.083],
          [0.057, 0.046, 0.049],
        ],
        8,
      );
      k.ink(0.48, () => {
        if (id === "scientist") oval(k, red, s * 0.096, -0.029, 0.026, 0.025, 0.046, 0.047);
        if (short) k.beam([0, -0.09, 0], [0, -0.235, 0.036], 0.067, skin, 8, 0.8);
        k.tube(
          0.076,
          0.078,
          0.038,
          id === "brawler"
            ? white
            : short
              ? skin
              : id === "runner"
                ? "#153367"
                : id === "postman"
                  ? "#263655"
                  : "#b6b4c7",
          { at: [0, -0.211, 0.028] },
          8,
        );
        oval(k, skin, 0, -0.271, 0.05, 0.073, 0.084, 0.067, 0, 1);
        oval(k, skin, -0.044 * s, -0.255, 0.098, 0.034, 0.052, 0.033, s * 0.38);
        if (sick)
          for (const x of [-0.039, 0, 0.039]) k.beam([x, -0.291, 0.052], [x, -0.376, 0.024], 0.025, skin, 5, 0.5);
      });
    }, paint);
  const leg = () =>
    model((k) => {
      k.profile(
        legs,
        [
          [-0.241, 0.077, 0.076],
          [-0.152, 0.081, 0.086, 0.012],
          [-0.043, 0.097, 0.098],
          [0.015, 0.088, 0.08],
        ],
        8,
      );
      k.profile(
        shoes,
        [
          [-0.336, 0.092, 0.132, 0.038],
          [-0.284, 0.096, 0.138, 0.043],
          [-0.247, 0.089, 0.113, 0.024],
          [-0.192, 0.078, 0.077],
        ],
        10,
      );
      k.ink(0.25, () =>
        k.tube(
          0.096,
          0.092,
          0.028,
          id === "runner" || id === "florist" ? white : ink,
          { at: [0, -0.323, 0.042], size: [1, 1, 1.49] },
          10,
        ),
      );
    }, paint);
  const body = {
    head: model((k) => {
      face(k, id, skin, brow, sick);
      style(k, id, covered, hair);
    }, paint),
    torso: model((k) => {
      k.tube(0.093, 0.092, 0.155, skin, { at: [0, 0.35, 0] }, 10);
      k.group(
        {
          size: [
            id === "butcher" || id === "scientist" ? 1.17 : id === "militiaman" || id === "brawler" ? 1.1 : 1,
            1,
            1,
          ],
        },
        () => clothes(k, id, top, legs),
      );
      if (infected)
        k.ink(0.22, () => {
          for (let i = 0; i < 3; i++) {
            const a = (i * 2 * Math.PI) / 3;
            k.ring(0.04, 0.012, "#ff3333", { at: [0.047 * Math.sin(a), 0.148 + 0.047 * Math.cos(a), 0.203] }, 8);
          }
        });
    }, paint),
    armLeft: arm(-1),
    armRight: arm(1),
    legLeft: leg(),
    legRight: leg(),
  };
  // Tuck the crown under fitted hats while leaving the face and lower locks intact.
  if (covered) {
    const pos = body.head.getAttribute("position");
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      if (y > 0.36) {
        const scale = 1 - Math.min(0.42, (y - 0.36) * 1.6);
        pos.setXYZ(i, pos.getX(i) * scale, 0.36 + (y - 0.36) * 0.82, pos.getZ(i) * scale);
      }
    }
    body.head.computeVertexNormals();
    body.head.computeBoundingSphere();
  }
  cache.set(key, body);
  return body;
}
