import { Vector3 } from "three";
import { MAPS, toWorld } from "../../board/board";
import { DECKS } from "../footing";
import { once } from "../once";
import type { Point } from "../shape";
import {
  boxAround,
  buildLand,
  buildWall,
  clamp01,
  hills,
  holds,
  insidePolygon,
  levelled,
  nearest,
  segments,
  smooth,
} from "../shape";

/** The land under Luna Pier: an island, a lighthouse rock, a hill for the coaster and a lake for the swans. */
const SEABED = -0.9;
export const SEA = -0.08;
export const LAKE = { x: 510, y: 1118, rx: 170, ry: 92, level: 0.16 };

const cut = (points: readonly Point[]) =>
  points.flatMap(([x, y], i): Point[] => {
    const [nx, ny] = points[(i + 1) % points.length]!;
    return [
      [x * 0.75 + nx * 0.25, y * 0.75 + ny * 0.25],
      [x * 0.25 + nx * 0.75, y * 0.25 + ny * 0.75],
    ];
  });
/** Cuts the corners off a closed line, twice, which leaves a soft one. */
const rounded = (corners: readonly Point[]) => cut(cut(corners));

/** Where the beach meets the sea. */
export const COAST = rounded([
  [285, 285],
  [320, 235],
  [420, 190],
  [465, 95],
  [540, 65],
  [615, 95],
  [655, 190],
  [760, 215],
  [835, 185],
  [860, 95],
  [960, 85],
  [995, 160],
  [1100, 160],
  [1235, 160],
  [1260, 95],
  [1380, 90],
  [1410, 190],
  [1465, 290],
  [1440, 400],
  [1345, 470],
  [1340, 700],
  [1360, 850],
  [1400, 950],
  [1490, 1040],
  [1490, 1210],
  [1420, 1290],
  [1300, 1330],
  [1190, 1450],
  [1110, 1480],
  [990, 1490],
  [900, 1420],
  [760, 1350],
  [695, 1440],
  [620, 1480],
  [545, 1450],
  [490, 1385],
  [430, 1445],
  [385, 1385],
  [330, 1345],
  [260, 1385],
  [185, 1360],
  [170, 1270],
  [190, 1160],
  [160, 1050],
  [175, 940],
  [145, 830],
  [150, 700],
  [165, 560],
  [180, 420],
  [230, 340],
]);
const COAST_SIDES = segments([...COAST, COAST[0]!]);
const COAST_BOX = boxAround(COAST, 80);

export const ROCK = rounded([
  [15, 55],
  [55, 10],
  [160, 8],
  [235, 50],
  [245, 140],
  [185, 185],
  [100, 205],
  [25, 205],
  [8, 130],
]);
/** Thunder Hill. */
export const HILL_TOP = rounded([
  [370, 345],
  [440, 302],
  [560, 302],
  [625, 355],
  [640, 450],
  [610, 545],
  [530, 555],
  [450, 510],
  [385, 480],
  [355, 410],
]);

const rock = hills([{ height: 1.2, band: 48, top: ROCK }]);
const hill = hills([{ height: 2.2, band: 62, top: HILL_TOP }]);
const level = levelled(MAPS.pier.edges, (id) => DECKS.has(id));

/** 0 far out at sea, 1 at the water, and more inland: 2 where the sand ends. */
function shore(x: number, y: number) {
  if (!holds(COAST_BOX, x, y)) return 0;
  const away = nearest(x, y, COAST_SIDES);
  return insidePolygon(x, y, COAST) ? 1 + clamp01(away / 120) : 1 - clamp01(away / 75);
}

export function heightAt(x: number, y: number): number {
  const land = shore(x, y);
  let height =
    land < 1
      ? SEABED + (SEA - 0.04 - SEABED) * smooth(land)
      : SEA - 0.04 + 0.27 * smooth(clamp01((land - 1) * 3)) + 0.2 * smooth(clamp01((land - 1.45) * 2));
  height = hill(x, y, rock(x, y, height));
  const lake = Math.hypot((x - LAKE.x) / LAKE.rx, (y - LAKE.y) / LAKE.ry);
  height += (-0.4 - height) * (1 - smooth(clamp01((lake - 0.82) / 0.3)));
  return level(x, y, height);
}

export const onGround = (x: number, y: number, lift = 0): [number, number, number] =>
  toWorld({ x, y, z: heightAt(x, y) + lift });

const HOMES = MAPS.pier.nodes.filter((node) => node.kind === "house");
/** The street lamp of each stall. House 8 stands on the skywalk, and so does its lamp. */
export const PIER_LAMPS = HOMES.map(({ id, x, y, z }) =>
  DECKS.has(id) ? toWorld({ x: x - 42, y: y + 36, z }) : onGround(x - 53, y + 25),
);
/** Where the waves can be heard. */
export const SHORE = COAST.filter((_, i) => i % 6 === 0).map(([x, y]) => new Vector3(...toWorld({ x, y, z: SEA })));

export const buildIsland = once(() => buildLand(heightAt));
/** The cut through the sea bed, and the cut through the water above it. */
export const buildSeaBed = once(() => buildWall(-2.1, heightAt));
export const buildSeaWall = once(() => buildWall(SEABED, () => SEA));
