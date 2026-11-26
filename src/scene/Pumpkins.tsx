import { MathUtils } from "three";
import { NODES } from "../board/board";
import { model } from "./kit";
import { once } from "./once";
import { onGround } from "./terrain";
import { Inked } from "./toon";

/** One beside the door of every second house. */
const DOORSTEPS = NODES.filter((node) => node.house && node.house % 2 === 1).map(({ x, y }, i) => ({
  at: onGround(x + 44, y + 40),
  turn: MathUtils.degToRad(-20 + ((i * 37) % 50)),
  size: 0.85 + ((i * 13) % 5) * 0.08,
}));

const buildPumpkins = once(() =>
  model((kit) => {
    for (const place of DOORSTEPS) {
      kit.group({ at: place.at, turn: [0, place.turn, 0], size: place.size }, () => {
        for (let i = 0; i < 7; i++) {
          const angle = (i / 7) * Math.PI * 2;
          const at = [Math.cos(angle) * 0.13, 0.19, Math.sin(angle) * 0.13] as const;
          kit.ball(0.17, i % 2 ? "#d96a1c" : "#e8792a", { at, size: [1, 1.1, 1] }, 1);
        }
        kit.beam([0, 0.34, 0], [0.04, 0.48, 0.02], 0.035, "#4c6b2f", 5, 0.7);
        // The candle inside shows through the cuts.
        for (const side of [-1, 1]) {
          kit.cone(0.05, 0.08, "#ffe27a", { at: [side * 0.09, 0.26, 0.28], turn: [-0.2, 0, 0] }, 3);
        }
        kit.box(0.2, 0.05, 0.05, "#ffe27a", { at: [0, 0.13, 0.28] });
        kit.box(0.04, 0.05, 0.06, "#d96a1c", { at: [-0.04, 0.15, 0.285] });
      });
    }
  }),
);

/** Carved pumpkins on the doorsteps around Halloween. */
export const Pumpkins = () => <Inked geometry={buildPumpkins()} fine />;
