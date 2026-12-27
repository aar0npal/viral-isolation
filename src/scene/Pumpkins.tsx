import { MathUtils } from "three";
import { useMemo } from "react";
import type { MapId } from "../board/board";
import { MAPS } from "../board/board";
import type { Triple } from "./kit";
import { model } from "./kit";
import { Inked } from "./toon";

interface PumpkinsProps {
  map: MapId;
  /** Finds the ground at a board pixel. */
  ground: (x: number, y: number) => Triple;
}

/** One beside the door of every second house. */
const doorsteps = ({ map, ground }: PumpkinsProps) =>
  MAPS[map].nodes
    .filter((node) => node.house && node.house % 2 === 1)
    .map(({ x, y }, i) => ({
      at: ground(x + 44, y + 40),
      turn: MathUtils.degToRad(-20 + ((i * 37) % 50)),
      size: 0.85 + ((i * 13) % 5) * 0.08,
    }));

const carve = (places: ReturnType<typeof doorsteps>) =>
  model((kit) => {
    for (const place of places) {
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
  });

/** Carved pumpkins on the doorsteps around Halloween. */
export function Pumpkins({ map, ground }: PumpkinsProps) {
  const pumpkins = useMemo(() => carve(doorsteps({ map, ground })), [map, ground]);
  return <Inked geometry={pumpkins} fine />;
}
