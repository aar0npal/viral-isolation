import type { SynthName } from "../audio/synth";
import type { Kit } from "./kit";

export interface Secret {
  id: string;
  name: string;
  /** Where to look, for players who read the list. */
  hint: string;
  /** Board pixels. */
  x: number;
  y: number;
  /** Size of the spot that answers a click. */
  reach: number;
  /** How high the surprise climbs out of its hiding place. */
  rise: number;
  says: string;
  sound: SynthName;
  build: (kit: Kit) => void;
}

const eyes = (kit: Kit, y: number, z: number, gap = 0.07, size = 0.035) => {
  for (const side of [-1, 1]) {
    kit.ball(size, "#fff27a", { at: [side * gap, y, z] }, 0);
    kit.ball(size * 0.5, "#0b0a0f", { at: [side * gap, y, z + size * 0.8] }, 0);
  }
};

/** Small surprises around the village. They never touch the rules. */
export const SECRETS: readonly Secret[] = [
  {
    id: "duck",
    name: "Rubber duck",
    hint: "Somebody went for a swim in the east yard.",
    x: 1465,
    y: 838,
    reach: 0.9,
    rise: 0.35,
    says: "Squeak!",
    sound: "squeak",
    build: (kit) => {
      kit.ball(0.24, "#e2c02c", { at: [0, 0.16, 0], size: [0.9, 0.75, 1.2] });
      kit.ball(0.16, "#e2c02c", { at: [0, 0.42, 0.12] });
      kit.cone(0.07, 0.14, "#d9702b", { at: [0, 0.4, 0.31], turn: [Math.PI / 2, 0, 0] }, 5);
      kit.cone(0.1, 0.16, "#e2c02c", { at: [0, 0.24, -0.28], turn: [-0.9, 0, 0] }, 4);
      eyes(kit, 0.47, 0.24);
    },
  },
  {
    id: "hand",
    name: "A helping hand",
    hint: "Not everybody rests in peace south of the wall.",
    x: 905,
    y: 880,
    reach: 0.5,
    rise: 0.5,
    says: "Need a hand?",
    sound: "groan",
    build: (kit) => {
      kit.beam([0, -0.5, 0], [0, 0.2, 0], 0.08, "#6d9a5a", 6, 0.85);
      kit.ball(0.12, "#6d9a5a", { at: [0, 0.28, 0], size: [1, 1, 0.6] });
      for (const [x, tilt] of [
        [-0.1, 0.35],
        [-0.035, 0.1],
        [0.035, -0.1],
        [0.1, -0.35],
      ] as const)
        kit.beam([x, 0.34, 0], [x - Math.sin(tilt) * 0.2, 0.53, 0.03], 0.028, "#6d9a5a", 5, 0.8);
      kit.beam([0.1, 0.24, 0.02], [0.24, 0.33, 0.06], 0.03, "#6d9a5a", 5, 0.8);
      kit.tube(0.1, 0.11, 0.12, "#2d2a38", { at: [0, 0, 0] }, 7);
    },
  },
  {
    id: "coin",
    name: "Lucky coin",
    hint: "Make a wish near the southern crossroads.",
    x: 516,
    y: 1112,
    reach: 0.5,
    rise: 1.1,
    says: "Plink!",
    sound: "plink",
    build: (kit) => {
      kit.tube(0.2, 0.2, 0.05, "#d8b02c", { at: [0, 0.2, 0], turn: [Math.PI / 2, 0, 0] }, 14);
      kit.tube(0.14, 0.14, 0.07, "#f0d560", { at: [0, 0.2, 0], turn: [Math.PI / 2, 0, 0] }, 14);
    },
  },
  {
    id: "frog",
    name: "Thirsty frog",
    hint: "One of the wells in the north has a tenant.",
    x: 716,
    y: 301,
    reach: 0.45,
    rise: 0.65,
    says: "Ribbit.",
    sound: "ribbit",
    build: (kit) => {
      kit.ball(0.2, "#4fae3a", { at: [0, 0.14, 0], size: [1.1, 0.75, 1] });
      for (const side of [-1, 1]) {
        kit.ball(0.08, "#4fae3a", { at: [side * 0.1, 0.29, 0.08] });
        kit.beam([side * 0.17, 0.1, 0], [side * 0.28, 0.02, 0.14], 0.035, "#3a8a2a", 5);
      }
      eyes(kit, 0.31, 0.15, 0.1, 0.04);
      kit.box(0.16, 0.015, 0.02, "#1f4d3a", { at: [0, 0.14, 0.2] });
    },
  },
  {
    id: "owl",
    name: "Night watch",
    hint: "Somebody sits in a pine in the far north-east and sees everything.",
    x: 1455,
    y: 40,
    reach: 0.7,
    rise: 2.35,
    says: "Whooo goes there?",
    sound: "hoot",
    build: (kit) => {
      kit.ball(0.2, "#7a5a42", { at: [0, 0.2, 0], size: [0.9, 1.15, 0.8] });
      kit.ball(0.14, "#b9ab95", { at: [0, 0.17, 0.09], size: [0.8, 1.1, 0.6] });
      for (const side of [-1, 1]) {
        kit.cone(0.05, 0.13, "#5a4031", { at: [side * 0.1, 0.45, 0.02], turn: [0, 0, side * -0.3] }, 4);
        kit.ball(0.09, "#5a4031", { at: [side * 0.18, 0.18, 0], size: [0.4, 1.3, 0.9] });
        kit.ball(0.065, "#e8e0d0", { at: [side * 0.07, 0.32, 0.12], size: [1, 1, 0.5] });
      }
      eyes(kit, 0.32, 0.16);
      kit.cone(0.03, 0.07, "#d9822b", { at: [0, 0.27, 0.18], turn: [2.4, 0, 0] }, 4);
    },
  },
  {
    id: "radio",
    name: "Last broadcast",
    hint: "The tower in town still has power.",
    x: 668,
    y: 790,
    reach: 0.55,
    rise: 1.6,
    says: "…crrk… is anyone out there? …crrk…",
    sound: "static",
    build: (kit) => {
      kit.box(0.42, 0.28, 0.16, "#474b54", { at: [0, 0.2, 0] });
      kit.tube(0.09, 0.09, 0.04, "#cfc4b0", { at: [-0.1, 0.2, 0.09], turn: [Math.PI / 2, 0, 0] }, 10);
      for (const y of [0.14, 0.2, 0.26]) kit.box(0.14, 0.02, 0.02, "#d8cf3a", { at: [0.1, y, 0.09] });
      kit.beam([0.16, 0.34, 0], [0.3, 0.68, 0], 0.014, "#8e939b", 4);
      kit.ball(0.03, "#ff4438", { at: [0.3, 0.7, 0] }, 0);
    },
  },
  {
    id: "turnip",
    name: "Prize turnip",
    hint: "The garden on the southern plateau grew something strange.",
    x: 1088,
    y: 1092,
    reach: 0.65,
    rise: 0.6,
    says: "Still fresh!",
    sound: "pop",
    build: (kit) => {
      kit.ball(0.2, "#d9b7d0", { at: [0, 0.2, 0], size: [1, 0.9, 1] });
      kit.ball(0.18, "#8a3f7a", { at: [0, 0.27, 0], size: [1, 0.7, 1] });
      kit.cone(0.05, 0.2, "#d9b7d0", { at: [0, -0.02, 0], turn: [Math.PI, 0, 0] }, 5);
      for (const angle of [0, 2.1, 4.2])
        kit.beam([0, 0.36, 0], [Math.cos(angle) * 0.16, 0.66, Math.sin(angle) * 0.16], 0.045, "#2f6b45", 4, 0.4);
      eyes(kit, 0.22, 0.17);
    },
  },
  {
    id: "ghost",
    name: "Former owner",
    hint: "One cart in the north yard never found its way home.",
    x: 350,
    y: 572,
    reach: 0.7,
    rise: 0.95,
    says: "That is my cart.",
    sound: "groan",
    build: (kit) => {
      kit.ball(0.22, "#dfe8ea", { at: [0, 0.42, 0] });
      kit.tube(0.22, 0.27, 0.36, "#dfe8ea", { at: [0, 0.24, 0] }, 9);
      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2;
        kit.cone(
          0.09,
          0.16,
          "#dfe8ea",
          { at: [Math.cos(angle) * 0.18, 0, Math.sin(angle) * 0.18], turn: [Math.PI, 0, 0] },
          5,
        );
      }
      for (const side of [-1, 1]) kit.ball(0.045, "#0b0a0f", { at: [side * 0.08, 0.45, 0.2] }, 0);
      kit.ball(0.05, "#0b0a0f", { at: [0, 0.33, 0.21], size: [0.8, 1.2, 0.5] }, 0);
    },
  },
  {
    id: "spider",
    name: "Eight-legged tenant",
    hint: "The big rope spool in the north yard is somebody's home.",
    x: 437,
    y: 510,
    reach: 0.55,
    rise: 0.85,
    says: "Do you mind?",
    sound: "pop",
    build: (kit) => {
      kit.ball(0.17, "#3a2d3b", { at: [0, 0.2, -0.08] });
      kit.ball(0.11, "#4b3a4c", { at: [0, 0.2, 0.12] });
      for (const side of [-1, 1])
        for (let i = 0; i < 4; i++) {
          const z = 0.14 - i * 0.09;
          kit.beam([side * 0.08, 0.2, z], [side * 0.27, 0.34, z * 1.8], 0.018, "#3a2d3b", 4);
          kit.beam([side * 0.27, 0.34, z * 1.8], [side * 0.4, 0.02, z * 2.4], 0.016, "#3a2d3b", 4);
        }
      eyes(kit, 0.24, 0.21, 0.045, 0.03);
    },
  },
  {
    id: "message",
    name: "Message in a bottle",
    hint: "The river brings more than fish. Look below the bridge.",
    x: 485,
    y: 1530,
    reach: 0.6,
    rise: 0.35,
    says: "“Do not open the gate.”",
    sound: "plop",
    build: (kit) => {
      kit.group({ turn: [0.5, 0, 0.5] }, () => {
        kit.tube(0.11, 0.11, 0.34, "#3f8f6a", { at: [0, 0.18, 0] }, 9);
        kit.cone(0.11, 0.12, "#3f8f6a", { at: [0, 0.41, 0] }, 9);
        kit.tube(0.04, 0.04, 0.12, "#3f8f6a", { at: [0, 0.48, 0] }, 7);
        kit.tube(0.045, 0.045, 0.06, "#8a6f4e", { at: [0, 0.56, 0] }, 7);
        kit.box(0.13, 0.2, 0.03, "#e8e0d0", { at: [0, 0.2, 0.1] });
      });
    },
  },
];
