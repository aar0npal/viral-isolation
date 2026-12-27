import type { BufferGeometry } from "three";
import type { Kit } from "./kit";
import { model } from "./kit";

export interface Hat {
  id: string;
  name: string;
  /** The medal that unlocks it. Hats without one are free. */
  medal?: string;
  /** A hint for a hat that no medal opens. */
  secret?: string;
  /** Who gives it away: the cat, the village itself, the end of the story, the snow, or the fireworks. */
  gift?: "cat" | "village" | "story" | "winter" | "newYear";
  build: (kit: Kit) => void;
}

/** Built around the head joint: the skull is centred near y 0.3 and ends near y 0.58. */
export const HATS: readonly Hat[] = [
  {
    id: "cap",
    name: "Cap",
    build: (kit) => {
      kit.ball(0.31, "#c4161c", { at: [0, 0.42, -0.02], size: [1.02, 0.72, 1.02] });
      kit.box(0.34, 0.04, 0.24, "#8d1014", { at: [0, 0.4, 0.34], turn: [0.12, 0, 0] });
      kit.ball(0.04, "#8d1014", { at: [0, 0.65, -0.02] }, 0);
    },
  },
  {
    id: "beanie",
    name: "Beanie",
    build: (kit) => {
      kit.ball(0.32, "#3b6ea5", { at: [0, 0.45, -0.03], size: [1, 0.85, 1] });
      kit.tube(0.325, 0.33, 0.12, "#e8e0d0", { at: [0, 0.4, -0.03] }, 12);
      kit.ball(0.09, "#e8e0d0", { at: [0, 0.75, -0.03], rough: 0.03 });
    },
  },
  {
    id: "ears",
    name: "Cat ears",
    gift: "cat",
    secret: "Somebody in the village has four legs and likes company.",
    build: (kit) => {
      kit.ring(0.29, 0.03, "#d9822b", { at: [0, 0.42, -0.02], turn: [0, 0, 0] }, 16);
      for (const side of [-1, 1]) {
        kit.cone(0.13, 0.26, "#d9822b", { at: [side * 0.18, 0.72, -0.02], turn: [0, Math.PI / 4, side * -0.2] }, 4);
        kit.cone(0.07, 0.16, "#e58a9a", { at: [side * 0.18, 0.7, 0.05], turn: [0, Math.PI / 4, side * -0.2] }, 4);
      }
    },
  },
  {
    id: "sunrise",
    name: "Sunrise",
    gift: "story",
    secret: "Live through every chapter of the story.",
    build: (kit) => {
      kit.ring(0.3, 0.035, "#e6a13a", { at: [0, 0.66, -0.12], turn: [Math.PI / 2, 0, 0] }, 20);
      for (let i = 0; i < 9; i++) {
        const angle = (i / 8) * Math.PI;
        const reach = i % 2 ? 0.44 : 0.48;
        const at = [Math.cos(angle) * reach, 0.66 + Math.sin(angle) * reach, -0.12] as const;
        kit.cone(0.05, i % 2 ? 0.14 : 0.2, "#ffd34d", { at, turn: [0, 0, angle - Math.PI / 2] }, 4);
      }
    },
  },
  {
    id: "winter",
    name: "Winter hat",
    gift: "winter",
    secret: "Come back when it snows.",
    build: (kit) => {
      kit.tube(0.33, 0.33, 0.13, "#f4efe6", { at: [0, 0.46, -0.02], rough: 0.02 }, 14);
      kit.cone(0.3, 0.46, "#c4161c", { at: [0, 0.72, -0.03], turn: [0, 0, 0.12] }, 12);
      kit.cone(0.13, 0.32, "#a81319", { at: [-0.13, 0.95, -0.03], turn: [0, 0, 1.5] }, 8);
      kit.ball(0.09, "#f4efe6", { at: [-0.32, 0.9, -0.03], rough: 0.02 });
    },
  },
  {
    id: "party",
    name: "Party hat",
    gift: "newYear",
    secret: "Celebrate the new year in the village.",
    build: (kit) => {
      kit.cone(0.24, 0.56, "#7a3fd6", { at: [0, 0.78, 0], turn: [0, 0, 0.1] }, 12);
      for (let i = 0; i < 7; i++) {
        const [angle, y] = [i * 2.2, 0.58 + i * 0.05];
        const reach = 0.235 - i * 0.022;
        const at = [Math.cos(angle) * reach, y, Math.sin(angle) * reach] as const;
        kit.ball(0.035, ["#d8cf3a", "#ff6a5e", "#7ac8ff"][i % 3]!, { at }, 0);
      }
      kit.ball(0.08, "#d8cf3a", { at: [-0.03, 1.07, 0], rough: 0.03 });
    },
  },
  {
    id: "duck",
    name: "Rubber duck",
    gift: "village",
    secret: "Find everything that hides in the village.",
    build: (kit) => {
      kit.ball(0.27, "#e2c02c", { at: [0, 0.7, -0.03], size: [0.9, 0.72, 1.2] });
      kit.ball(0.18, "#e2c02c", { at: [0, 0.99, 0.1] });
      kit.cone(0.08, 0.16, "#d9702b", { at: [0, 0.97, 0.31], turn: [Math.PI / 2, 0, 0] }, 5);
      kit.cone(0.11, 0.18, "#e2c02c", { at: [0, 0.8, -0.35], turn: [-0.9, 0, 0] }, 4);
      for (const side of [-1, 1]) kit.ball(0.03, "#0b0a0f", { at: [side * 0.09, 1.04, 0.25] }, 0);
    },
  },
  {
    id: "cone",
    name: "Traffic cone",
    medal: "burglar",
    build: (kit) => {
      kit.box(0.62, 0.05, 0.62, "#e8681c", { at: [0, 0.52, 0] });
      kit.tube(0.05, 0.24, 0.62, "#e8681c", { at: [0, 0.85, 0] }, 12);
      kit.tube(0.115, 0.16, 0.14, "#f4efe6", { at: [0, 0.88, 0] }, 12);
    },
  },
  {
    id: "helmet",
    name: "Miner's helmet",
    medal: "batter",
    build: (kit) => {
      kit.ball(0.34, "#e6b422", { at: [0, 0.44, -0.02], size: [1, 0.78, 1.05] });
      kit.tube(0.4, 0.4, 0.04, "#e6b422", { at: [0, 0.41, 0] }, 14);
      kit.tube(0.09, 0.09, 0.1, "#474b54", { at: [0, 0.56, 0.3], turn: [Math.PI / 2, 0, 0] }, 10);
      kit.tube(0.07, 0.07, 0.03, "#fff6c9", { at: [0, 0.56, 0.36], turn: [Math.PI / 2, 0, 0] }, 10);
    },
  },
  {
    id: "nurse",
    name: "Nurse's cap",
    medal: "medic",
    build: (kit) => {
      kit.box(0.5, 0.2, 0.3, "#f4efe6", { at: [0, 0.62, -0.02], turn: [-0.15, 0, 0] });
      kit.box(0.14, 0.05, 0.02, "#c4161c", { at: [0, 0.63, 0.14], turn: [-0.15, 0, 0] });
      kit.box(0.05, 0.14, 0.02, "#c4161c", { at: [0, 0.63, 0.14], turn: [-0.15, 0, 0] });
    },
  },
  {
    id: "postman",
    name: "Postman's hat",
    medal: "courier",
    build: (kit) => {
      kit.tube(0.38, 0.31, 0.18, "#2c4a7c", { at: [0, 0.56, -0.03] }, 12);
      kit.tube(0.315, 0.32, 0.08, "#1d2c4a", { at: [0, 0.45, -0.03] }, 12);
      kit.box(0.36, 0.03, 0.18, "#14181f", { at: [0, 0.42, 0.33], turn: [0.35, 0, 0] });
      kit.box(0.1, 0.08, 0.02, "#d8cf3a", { at: [0, 0.55, 0.33] });
    },
  },
  {
    id: "tophat",
    name: "Top hat",
    medal: "first",
    build: (kit) => {
      kit.tube(0.44, 0.44, 0.04, "#1f1b26", { at: [0, 0.5, 0] }, 14);
      kit.tube(0.31, 0.27, 0.46, "#1f1b26", { at: [0, 0.74, 0] }, 14);
      kit.tube(0.285, 0.283, 0.09, "#7a3fd6", { at: [0, 0.57, 0] }, 14);
    },
  },
  {
    id: "propeller",
    name: "Propeller hat",
    medal: "runner",
    build: (kit) => {
      kit.ball(0.31, "#d8cf3a", { at: [0, 0.43, -0.02], size: [1, 0.74, 1] });
      for (const side of [-1, 1]) kit.box(0.02, 0.16, 0.44, "#c4161c", { at: [side * 0.29, 0.44, -0.02] });
      kit.tube(0.02, 0.02, 0.16, "#474b54", { at: [0, 0.72, -0.02] }, 6);
      kit.box(0.56, 0.02, 0.08, "#3b82d6", { at: [0, 0.8, -0.02], turn: [0.3, 0.5, 0] });
    },
  },
  {
    id: "witch",
    name: "Witch's hat",
    medal: "back",
    build: (kit) => {
      kit.tube(0.52, 0.55, 0.04, "#3a2650", { at: [0, 0.49, 0], turn: [0.08, 0, 0.05] }, 12);
      kit.tube(0.16, 0.31, 0.32, "#3a2650", { at: [0, 0.66, 0] }, 10);
      kit.cone(0.16, 0.36, "#3a2650", { at: [0.06, 0.95, -0.05], turn: [-0.3, 0, -0.4] }, 10);
      kit.tube(0.285, 0.3, 0.08, "#4fae3a", { at: [0, 0.55, 0] }, 10);
    },
  },
  {
    id: "halo",
    name: "Halo",
    medal: "clean",
    build: (kit) => kit.ring(0.25, 0.035, "#ffe86a", { at: [0, 0.84, -0.03], turn: [Math.PI / 2 - 0.15, 0, 0] }, 20),
  },
  {
    id: "crown",
    name: "Crown",
    medal: "everyone",
    build: (kit) => {
      kit.tube(0.31, 0.28, 0.16, "#e6b422", { at: [0, 0.55, 0] }, 10);
      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2 + Math.PI / 2;
        const at = [Math.cos(angle) * 0.28, 0.7, Math.sin(angle) * 0.28] as const;
        kit.cone(0.08, 0.2, "#e6b422", { at }, 4);
        kit.ball(0.035, i % 2 ? "#c4161c" : "#3b82d6", { at: [at[0] * 1.08, 0.55, at[2] * 1.08] }, 0);
      }
    },
  },
  {
    id: "horns",
    name: "Horns",
    medal: "outbreak",
    build: (kit) => {
      for (const side of [-1, 1]) {
        kit.beam([side * 0.2, 0.5, 0], [side * 0.36, 0.7, 0.02], 0.08, "#8d1014", 6, 0.75);
        kit.cone(0.06, 0.26, "#5a0a0d", { at: [side * 0.36, 0.82, 0.02], turn: [0, 0, side * 0.12] }, 6);
      }
    },
  },
  {
    id: "chef",
    name: "Chef's hat",
    medal: "swift",
    build: (kit) => {
      kit.tube(0.29, 0.28, 0.2, "#f4efe6", { at: [0, 0.56, 0] }, 12);
      for (const [x, z] of [
        [0.14, 0.08],
        [-0.14, 0.06],
        [0, -0.14],
        [0.02, 0.04],
      ] as const) {
        kit.ball(0.2, "#f4efe6", { at: [x, 0.76, z], rough: 0.02 });
      }
    },
  },
  {
    id: "mushroom",
    name: "Mushroom",
    medal: "evolved",
    build: (kit) => {
      kit.tube(0.12, 0.15, 0.2, "#e8e0d0", { at: [0, 0.62, 0] }, 8);
      kit.ball(0.42, "#c4161c", { at: [0, 0.76, 0], size: [1, 0.55, 1] });
      for (const [x, y, z] of [
        [0.18, 0.93, 0.18],
        [-0.22, 0.9, 0.14],
        [0.02, 0.97, -0.16],
        [0, 0.88, 0.32],
      ] as const) {
        kit.ball(0.06, "#f4efe6", { at: [x, y, z], size: [1, 0.6, 1] }, 1);
      }
    },
  },
  {
    id: "pot",
    name: "Cooking pot",
    medal: "packrat",
    build: (kit) => {
      kit.tube(0.31, 0.33, 0.3, "#6d747e", { at: [0, 0.56, 0], turn: [0.05, 0, 0.06] }, 14);
      kit.tube(0.34, 0.35, 0.03, "#4f555e", { at: [0, 0.42, 0], turn: [0.05, 0, 0.06] }, 14);
      kit.beam([0.3, 0.62, 0.05], [0.58, 0.66, 0.1], 0.035, "#2d2327", 6);
      kit.ball(0.04, "#8e96a1", { at: [0, 0.72, 0] }, 0);
    },
  },
  {
    id: "headband",
    name: "Runner's headband",
    medal: "sprint",
    build: (kit) => {
      kit.tube(0.325, 0.325, 0.1, "#f4efe6", { at: [0, 0.44, -0.01] }, 16);
      kit.tube(0.33, 0.33, 0.035, "#3b82d6", { at: [0, 0.44, -0.01] }, 16);
      for (const side of [-1, 1])
        for (let i = 0; i < 3; i++) {
          const at = [side * (0.37 + i * 0.045), 0.6 - i * 0.075, -0.04 - i * 0.03] as const;
          kit.box(0.05, 0.3 - i * 0.06, 0.09, "#f4efe6", { at, turn: [-0.35, 0, side * -(0.3 + i * 0.3)] });
        }
    },
  },
  {
    id: "bucket",
    name: "Bucket",
    medal: "spit",
    build: (kit) => {
      kit.tube(0.25, 0.35, 0.42, "#5f8f8a", { at: [0, 0.6, 0], turn: [-0.08, 0, 0.1] }, 14);
      kit.tube(0.37, 0.37, 0.04, "#47706c", { at: [0.02, 0.4, 0.02], turn: [-0.08, 0, 0.1] }, 14);
      kit.ball(0.1, "#6fe04f", { at: [0.2, 0.56, 0.24], size: [0.8, 1.5, 0.5] }, 1);
      kit.ball(0.07, "#6fe04f", { at: [0.1, 0.5, 0.31], size: [0.8, 1.3, 0.5] }, 1);
    },
  },
  {
    id: "candle",
    name: "Candle",
    medal: "owl",
    build: (kit) => {
      kit.tube(0.26, 0.2, 0.05, "#9a7b3c", { at: [0, 0.535, 0] }, 14);
      kit.ring(0.08, 0.02, "#9a7b3c", { at: [0.31, 0.555, 0] }, 10);
      kit.tube(0.1, 0.11, 0.34, "#f1e6cc", { at: [0, 0.72, 0], rough: 0.01 }, 10);
      kit.ball(0.035, "#f1e6cc", { at: [0.1, 0.75, 0.03], size: [0.8, 1.8, 0.8] }, 0);
      kit.ball(0.06, "#ff9a2e", { at: [0, 0.97, 0], size: [0.8, 1.7, 0.8] }, 1);
      kit.ball(0.03, "#fff3b0", { at: [0, 0.95, 0.04], size: [0.8, 1.6, 0.8] }, 0);
    },
  },
  {
    id: "pumpkin",
    name: "Pumpkin lid",
    medal: "ghost",
    build: (kit) => {
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2;
        const at = [Math.cos(angle) * 0.17, 0.55, Math.sin(angle) * 0.17] as const;
        kit.ball(0.2, i % 2 ? "#d96a1c" : "#e8792a", { at, size: [1, 0.85, 1] }, 1);
      }
      kit.beam([0, 0.68, 0], [0.06, 0.88, 0.04], 0.05, "#4c6b2f", 6, 0.7);
      kit.box(0.2, 0.02, 0.12, "#5f8238", { at: [-0.14, 0.75, 0.04], turn: [0.2, 0.5, 0.25] });
    },
  },
];

const built = new Map<string, BufferGeometry>();

/** Null for bare heads, and for hats this version does not know. */
export function hatGeometry(id: string | undefined): BufferGeometry | null {
  const hat = HATS.find((other) => other.id === id);
  if (!hat) return null;
  const geometry = built.get(hat.id) ?? model(hat.build);
  built.set(hat.id, geometry);
  return geometry;
}
