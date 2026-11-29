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

export interface Look {
  title: string;
  /** One line for the character screen. It has no effect on the rules. */
  about: string;
  skin: string;
  top: string;
  sleeve: string;
  legs: string;
  shoes: string;
  brow: string;
  wide?: number;
  head: (kit: Kit) => void;
  torso?: (kit: Kit) => void;
}

const HEAD = 0.27;

/** A cap of hair hugging the skull. */
const cap = (kit: Kit, color: string, rough = 0.03) => {
  kit.ball(HEAD * 1.1, color, { at: [0, 0.33, -0.05], size: [1.04, 0.86, 1], rough });
};
const fringe = (kit: Kit, color: string, tilt = 0.2) => {
  for (const [x, y] of [
    [-0.14, 0.4],
    [0, 0.44],
    [0.14, 0.4],
  ] as const) {
    kit.ball(0.1, color, { at: [x, y, 0.17], turn: [0, 0, tilt], size: [1.1, 0.7, 0.7], rough: 0.02 }, 0);
  }
};
const beard = (kit: Kit, color: string) => {
  kit.ball(0.17, color, { at: [0, 0.1, 0.15], size: [1.1, 0.8, 0.7], rough: 0.03 });
  for (const x of [-0.06, 0.06]) kit.box(0.11, 0.045, 0.05, color, { at: [x, 0.19, 0.27], turn: [0, 0, x * 4] });
};
const tie = (kit: Kit, color: string) => {
  kit.box(0.06, 0.2, 0.03, color, { at: [0, 0.18, 0.165] });
  kit.box(0.08, 0.05, 0.04, color, { at: [0, 0.3, 0.165] });
};

/** The eight survivors, modelled from the team's character art. */
export const SURVIVOR_LOOKS: readonly Look[] = [
  {
    title: "The Student",
    about: "Missed the last bus out. Still has homework due on Monday.",
    skin: "#d8a98c",
    top: "#cfcbd8",
    sleeve: "#cfcbd8",
    legs: "#33344a",
    shoes: "#241f22",
    brow: "#5d4a45",
    head: (kit) => {
      cap(kit, "#7d6660");
      fringe(kit, "#7d6660", 0.5);
      for (const x of [-0.27, 0.27]) {
        for (let i = 0; i < 3; i++) kit.ball(0.065, "#6a544f", { at: [x, 0.17 - i * 0.1, -0.02] }, 0);
        kit.box(0.07, 0.03, 0.07, "#8f1a1c", { at: [x, -0.06, -0.02] });
      }
    },
    torso: (kit) => {
      tie(kit, "#34456e");
      for (const x of [-0.13, 0.13]) kit.box(0.05, 0.34, 0.31, "#5a4031", { at: [x, 0.18, 0] });
    },
  },
  {
    title: "The Prefect",
    about: "Knows every rule in the handbook. None of them cover this.",
    skin: "#d9ae90",
    top: "#d5d1de",
    sleeve: "#d5d1de",
    legs: "#3a3f55",
    shoes: "#241f22",
    brow: "#7a6326",
    head: (kit) => {
      cap(kit, "#b59a3e", 0.045);
      fringe(kit, "#c7ab4a", -0.5);
      kit.cone(0.08, 0.18, "#c7ab4a", { at: [0.1, 0.62, 0], turn: [0, 0, -0.6] }, 5);
    },
    torso: (kit) => tie(kit, "#c2a13a"),
  },
  {
    title: "The Militiaman",
    about: "Stayed at the post when the others ran. Regrets it a little.",
    skin: "#b9805f",
    top: "#3f7a45",
    sleeve: "#3f7a45",
    legs: "#2b2f35",
    shoes: "#4a3527",
    brow: "#d5d0c8",
    wide: 1.18,
    head: (kit) => {
      kit.ball(HEAD * 1.16, "#8b8f98", { at: [0, 0.34, -0.03], size: [1.05, 0.88, 1.05] }, 1);
      kit.box(0.06, 0.36, 0.5, "#a9adb5", { at: [0, 0.48, 0] });
      kit.tube(0.31, 0.32, 0.07, "#6d717a", { at: [0, 0.31, -0.02] }, 10);
      beard(kit, "#d5d0c8");
    },
    torso: (kit) => {
      kit.box(0.46, 0.08, 0.33, "#2a2320", { at: [0, 0.05, 0] });
      kit.box(0.08, 0.42, 0.33, "#2f5c36", { at: [0, 0.2, 0], turn: [0, 0, 0.6] });
    },
  },
  {
    title: "The Elder",
    about: "Has outlived three doctors. Does not plan to stop now.",
    skin: "#c99a80",
    top: "#4d3a58",
    sleeve: "#5c4469",
    legs: "#3a2c44",
    shoes: "#2b2226",
    brow: "#3a3035",
    wide: 1.1,
    head: (kit) => {
      for (const x of [-0.25, 0.25])
        kit.ball(0.12, "#b9bfd0", { at: [x, 0.26, -0.05], size: [0.7, 1.2, 1], rough: 0.03 });
      beard(kit, "#d6d9e3");
    },
    torso: (kit) => {
      for (const x of [-0.06, 0.06]) kit.box(0.035, 0.4, 0.31, "#8a2f5a", { at: [x, 0.18, 0.02] });
      kit.box(0.5, 0.2, 0.36, "#4d3a58", { at: [0, -0.02, 0] });
    },
  },
  {
    title: "The Brawler",
    about: "Banned from two taverns. Finally hitting something useful.",
    skin: "#c08d72",
    top: "#a83a2c",
    sleeve: "#c08d72",
    legs: "#2f3038",
    shoes: "#1f1a1c",
    brow: "#2c1f22",
    wide: 1.12,
    head: (kit) => {
      for (let i = 0; i < 9; i++) {
        const angle = (i / 9) * Math.PI * 2;
        kit.ball(
          0.12,
          "#3a2530",
          { at: [Math.cos(angle) * 0.18, 0.45, Math.sin(angle) * 0.17 - 0.04], rough: 0.02 },
          0,
        );
      }
      kit.ball(0.2, "#3a2530", { at: [0, 0.48, -0.05], rough: 0.04 });
      kit.box(0.13, 0.05, 0.03, "#e6d3b8", { at: [0.13, 0.34, 0.25], turn: [0, 0.4, 0.3] });
    },
    torso: (kit) => {
      for (const x of [-0.13, 0.13]) kit.box(0.06, 0.34, 0.31, "#3f3a3c", { at: [x, 0.18, 0] });
      kit.box(0.34, 0.14, 0.31, "#3f3a3c", { at: [0, 0.07, 0] });
    },
  },
  {
    title: "The Runner",
    about: "Fastest in the village, and first to hear the screaming.",
    skin: "#8a5a41",
    top: "#1f4f9c",
    sleeve: "#1f4f9c",
    legs: "#4a4038",
    shoes: "#c9c4ba",
    brow: "#1f1512",
    head: (kit) => {
      cap(kit, "#33221d", 0.05);
      kit.cone(0.08, 0.16, "#33221d", { at: [0.04, 0.63, 0.02] }, 5);
    },
    torso: (kit) => {
      kit.box(0.16, 0.36, 0.05, "#a59a72", { at: [0, 0.2, 0.15] });
      kit.ring(0.15, 0.06, "#17407f", { at: [0, 0.37, -0.06], turn: [1.2, 0, 0] });
    },
  },
  {
    title: "The Florist",
    about: "Grew half the flowers on the plateau. Wants the garden back.",
    skin: "#dcae8c",
    top: "#75922c",
    sleeve: "#8aa836",
    legs: "#3d4a6b",
    shoes: "#d8cfc0",
    brow: "#5a3518",
    head: (kit) => {
      cap(kit, "#7b4a22");
      fringe(kit, "#8a5529", 0.7);
      kit.ball(0.19, "#7b4a22", { at: [0, 0.12, -0.2], size: [1.35, 1.7, 0.6], rough: 0.04 });
      for (const x of [-0.24, 0.24])
        kit.ball(0.09, "#8a5529", { at: [x, 0.08, 0.04], size: [0.8, 2.3, 0.8], rough: 0.02 });
    },
  },
  {
    title: "The Professor",
    about: "Wrote the paper on this virus. Nobody read it.",
    skin: "#7a5138",
    top: "#d9d9de",
    sleeve: "#d9d9de",
    legs: "#2c2c33",
    shoes: "#1f1a1c",
    brow: "#cfd2d8",
    wide: 1.06,
    head: (kit) => {
      cap(kit, "#c3c6cd", 0.05);
      for (const [x, tilt] of [
        [-0.16, 0.6],
        [0, 0],
        [0.16, -0.6],
      ] as const) {
        kit.cone(0.1, 0.26, "#d5d8de", { at: [x, 0.62, -0.03], turn: [-0.2, 0, tilt] }, 5);
      }
      beard(kit, "#d5d8de");
    },
    torso: (kit) => {
      kit.box(0.14, 0.38, 0.05, "#2c2c33", { at: [0, 0.2, 0.145] });
      kit.box(0.07, 0.08, 0.04, "#b3261e", { at: [0, 0.32, 0.17], turn: [0, 0, Math.PI / 4] });
      kit.box(0.46, 0.2, 0.34, "#d9d9de", { at: [0, -0.04, -0.01] });
    },
  },
];

const wounds = (kit: Kit) => {
  for (const [x, y, z] of [
    [0.14, 0.44, 0.17],
    [-0.17, 0.36, 0.17],
    [0.02, 0.52, 0.1],
  ] as const) {
    kit.ball(0.05, "#a3232b", { at: [x, y, z], size: [1, 1, 0.5] }, 0);
  }
};

export const VIRAL_LOOKS: readonly Look[] = [
  {
    title: "The First Subject",
    about: "Signed up for a paid trial. Read the small print too late.",
    skin: "#4f7f56",
    top: "#4f7f56",
    sleeve: "#4f7f56",
    legs: "#5a3330",
    shoes: "#3f6a47",
    brow: "#24402c",
    wide: 0.94,
    head: (kit) => {
      cap(kit, "#7a7d78", 0.06);
      for (const x of [-0.22, -0.08, 0.1, 0.24]) {
        kit.ball(0.07, "#8b8e88", { at: [x, 0.28, 0.17], size: [0.7, 2, 0.6], rough: 0.02 }, 0);
      }
      wounds(kit);
    },
    torso: (kit) => {
      for (const y of [0.12, 0.2, 0.28]) kit.box(0.3, 0.025, 0.03, "#2f4f36", { at: [0, y, 0.15] });
      kit.box(0.2, 0.12, 0.05, "#7d2a2a", { at: [0.06, 0.08, 0.14], rough: 0.02 });
    },
  },
  {
    title: "The Scientist",
    about: "Swore the containment was perfect. Tested it personally.",
    skin: "#58904a",
    top: "#b9c0c6",
    sleeve: "#b9c0c6",
    legs: "#3d5c38",
    shoes: "#3f6a47",
    brow: "#24402c",
    wide: 1.3,
    head: (kit) => {
      kit.ball(HEAD, "#58904a", { at: [0, 0.4, -0.04], rough: 0.02 });
      wounds(kit);
      kit.box(0.2, 0.09, 0.05, "#3a0d10", { at: [0, 0.12, 0.24] });
      for (const x of [-0.06, 0, 0.06])
        kit.cone(0.02, 0.05, "#e8e0d0", { at: [x, 0.15, 0.27], turn: [Math.PI, 0, 0] }, 4);
    },
    torso: (kit) => {
      kit.box(0.16, 0.38, 0.05, "#7d2a2a", { at: [0, 0.2, 0.145], rough: 0.02 });
      kit.box(0.48, 0.22, 0.34, "#b9c0c6", { at: [0, -0.05, -0.02], rough: 0.04 });
      kit.box(0.12, 0.09, 0.03, "#8f1a1c", { at: [-0.16, 0.1, 0.16] });
    },
  },
  {
    title: "The Butcher",
    about: "Always said he knew what was in the sausages. He was wrong.",
    skin: "#6d8a4c",
    top: "#6b2b2b",
    sleeve: "#6b2b2b",
    legs: "#2e3038",
    shoes: "#1f1c20",
    brow: "#2b2016",
    wide: 1.4,
    head: (kit) => {
      kit.ball(HEAD * 1.04, "#6d8a4c", { at: [0, 0.36, -0.03], rough: 0.015 });
      wounds(kit);
      kit.box(0.24, 0.07, 0.07, "#2b2016", { at: [0, 0.17, 0.25], rough: 0.015 });
      for (const x of [-0.12, 0.12]) kit.box(0.06, 0.13, 0.06, "#2b2016", { at: [x, 0.12, 0.23], rough: 0.015 });
      kit.box(0.12, 0.04, 0.04, "#3a0d10", { at: [0, 0.11, 0.26] });
    },
    torso: (kit) => {
      kit.box(0.3, 0.46, 0.05, "#d8d0c0", { at: [0, 0.1, 0.17], rough: 0.015 });
      kit.box(0.46, 0.05, 0.36, "#8a7f70", { at: [0, 0.12, 0] });
      kit.box(0.14, 0.16, 0.03, "#8f1a1c", { at: [0.05, 0.16, 0.2], rough: 0.03 });
      kit.box(0.07, 0.07, 0.03, "#a3232b", { at: [-0.08, 0.02, 0.2], rough: 0.02 });
    },
  },
  {
    title: "The Bride",
    about: "The wedding was on Saturday. She is still waiting for the toast.",
    skin: "#7fa27c",
    top: "#e4dfe6",
    sleeve: "#e4dfe6",
    legs: "#d5cfd8",
    shoes: "#b9b2be",
    brow: "#4a3a4a",
    wide: 0.95,
    head: (kit) => {
      cap(kit, "#2f2733", 0.04);
      fringe(kit, "#2f2733", -0.3);
      kit.ball(HEAD * 1.25, "#eceaf2", { at: [0, 0.3, -0.13], size: [1.08, 1, 0.75], rough: 0.03 });
      kit.box(0.56, 0.42, 0.06, "#eceaf2", { at: [0, -0.02, -0.27], turn: [0.12, 0, 0], rough: 0.03 });
      for (const x of [-0.16, -0.05, 0.06, 0.17]) kit.ball(0.05, "#c7566b", { at: [x, 0.52, 0.12], rough: 0.01 }, 0);
      kit.ball(0.045, "#a3232b", { at: [0.15, 0.2, 0.21], size: [1, 1, 0.5] }, 0);
    },
    torso: (kit) => {
      kit.cone(0.34, 0.42, "#e4dfe6", { at: [0, -0.08, 0], rough: 0.02 }, 12);
      kit.ring(0.2, 0.025, "#c7566b", { at: [0, 0.12, 0], turn: [Math.PI / 2, 0, 0] }, 14);
      kit.box(0.1, 0.1, 0.03, "#8f1a1c", { at: [-0.07, 0.26, 0.15], rough: 0.02 });
    },
  },
  {
    title: "The Postman",
    about: "Neither snow nor rain nor death. Your parcel is still out for delivery.",
    skin: "#5f8f7c",
    top: "#2f4f86",
    sleeve: "#2f4f86",
    legs: "#27324f",
    shoes: "#1c1a20",
    brow: "#33424a",
    head: (kit) => {
      kit.ball(HEAD * 1.08, "#2f4f86", { at: [0, 0.42, -0.02], size: [1.08, 0.6, 1.08] });
      kit.box(0.4, 0.035, 0.2, "#17203a", { at: [0, 0.4, 0.27], turn: [0.2, 0, 0] });
      kit.box(0.1, 0.09, 0.03, "#d8b13a", { at: [0, 0.48, 0.27] });
      kit.ball(0.05, "#a3232b", { at: [-0.17, 0.3, 0.19], size: [1, 1, 0.5] }, 0);
      kit.box(0.16, 0.06, 0.04, "#3a0d10", { at: [0, 0.13, 0.25] });
    },
    torso: (kit) => {
      kit.box(0.05, 0.56, 0.36, "#6b4a2c", { at: [0, 0.16, 0], turn: [0, 0, -0.62] });
      kit.box(0.16, 0.22, 0.26, "#7d5735", { at: [0.25, 0.0, 0.02] });
      kit.box(0.02, 0.13, 0.16, "#ece6d8", { at: [0.26, 0.13, 0.02], turn: [0.3, 0, 0] });
      for (const y of [0.1, 0.2, 0.3]) kit.ball(0.018, "#d8b13a", { at: [0, y, 0.175] }, 0);
    },
  },
];

function face(kit: Kit, look: Look, sick: boolean) {
  kit.ball(HEAD, look.skin, { at: [0, 0.27, 0], size: [1, 0.96, 0.94] });
  for (const x of [-0.27, 0.27]) kit.ball(0.06, look.skin, { at: [x, 0.25, 0] }, 0);
  kit.ball(0.035, look.skin, { at: [0, 0.22, 0.27] }, 0);
  for (const x of [-0.1, 0.1]) {
    kit.ball(sick ? 0.052 : 0.038, sick ? "#f2e9a0" : "#17120f", { at: [x, 0.28, 0.235], size: [0.9, 1.3, 0.5] });
    if (sick) kit.ball(0.02, "#8f1a1c", { at: [x, 0.28, 0.266] }, 0);
    // Angry brows slant inwards.
    kit.box(0.11, 0.032, 0.04, look.brow, { at: [x, 0.365, 0.235], turn: [0, 0, sick ? Math.sign(x) * 0.45 : -x] });
  }
  if (!sick) kit.box(0.09, 0.02, 0.03, "#6b2f2a", { at: [0, 0.15, 0.25] });
}

/** Infected survivors drain to grey-green, like the flipped side of the wooden pieces. */
const infection = (color: Color) => {
  const grey = color.r * 0.3 + color.g * 0.59 + color.b * 0.11;
  return color.lerp(new Color(grey * 0.75, grey * 0.95, grey * 0.72), 0.86);
};

function buildBody(look: Look, sick: boolean, paint?: (color: Color) => Color): Body {
  const wide = look.wide ?? 1;
  const arm = (kit: Kit) => {
    kit.tube(0.075, 0.085, 0.24, look.sleeve, { at: [0, -0.1, 0] }, 6);
    kit.ball(0.075, look.skin, { at: [0, -0.26, 0] });
    if (sick)
      for (const x of [-0.04, 0, 0.04])
        kit.cone(0.018, 0.09, look.skin, { at: [x, -0.34, 0.02], turn: [Math.PI, 0, 0] }, 4);
  };
  const leg = (kit: Kit) => {
    kit.tube(0.09, 0.08, 0.26, look.legs, { at: [0, -0.12, 0] }, 6);
    kit.box(0.14, 0.09, 0.22, look.shoes, { at: [0, -0.28, 0.03] });
  };
  return {
    torso: model((kit) => {
      kit.group({ size: [wide, 1, 1] }, () => {
        kit.tube(0.17, 0.21, 0.4, look.top, { at: [0, 0.18, 0], size: [1.1, 1, 0.8] }, 9);
        look.torso?.(kit);
      });
      if (paint) {
        // A biohazard badge marks the infected.
        for (let i = 0; i < 3; i++) {
          const angle = Math.PI / 2 + (i * Math.PI * 2) / 3;
          kit.ring(0.05, 0.016, "#ff2a2a", { at: [Math.cos(angle) * 0.055, 0.2 + Math.sin(angle) * 0.055, 0.2] }, 8);
        }
      }
    }, paint),
    head: model((kit) => {
      face(kit, look, sick);
      look.head(kit);
    }, paint),
    armLeft: model(arm, paint),
    armRight: model(arm, paint),
    legLeft: model(leg, paint),
    legRight: model(leg, paint),
  };
}

const cache = new Map<string, Body>();

/** Models are built once per look and shared by every piece that uses them. */
export function bodyFor(role: "survivor" | "viral", look: number, infected = false): Body {
  const key = `${role}-${look}-${infected}`;
  const known = cache.get(key);
  if (known) return known;
  const looks = role === "viral" ? VIRAL_LOOKS : SURVIVOR_LOOKS;
  const body = buildBody(
    looks[(look - 1) % looks.length]!,
    role === "viral" || infected,
    infected ? infection : undefined,
  );
  cache.set(key, body);
  return body;
}

export function describeLook(role: "survivor" | "viral", look: number): Pick<Look, "title" | "about"> {
  const looks = role === "viral" ? VIRAL_LOOKS : SURVIVOR_LOOKS;
  return looks[(look - 1) % looks.length]!;
}
