import { CanvasTexture, SRGBColorSpace } from "three";
import { getNode, MAPS } from "../../board/board";
import { DECKS } from "../footing";
import { once } from "../once";
import type { Point } from "../shape";
import { COAST, HILL_TOP, LAKE, ROCK } from "./island";

/** Paints the ground of the park: no picture to download, and the ink never blurs. */

const SIZE = 2048;
const INK = "#0d0a10";

/** Even steps that look like chance, and fall the same way every time. */
const scatter = (i: number, salt = 0): Point => [
  ((i * 0.754877 + salt * 0.31) % 1) * 1600,
  ((i * 0.56984 + salt * 0.17) % 1) * 1600,
];

const outline = (points: readonly Point[]) => {
  const path = new Path2D();
  for (const [x, y] of points) path.lineTo(x, y);
  path.closePath();
  return path;
};
const circle = (x: number, y: number, rx: number, ry = rx) => {
  const path = new Path2D();
  path.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  return path;
};

export const paintGround = once(() => {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const pen = canvas.getContext("2d")!;
  pen.scale(SIZE / 1600, SIZE / 1600);
  pen.lineCap = pen.lineJoin = "round";
  const fill = (path: Path2D, color: string) => {
    pen.fillStyle = color;
    // oxlint-disable-next-line unicorn/no-array-fill-with-reference-type -- a canvas, not an array
    pen.fill(path);
  };
  const draw = (path: Path2D, color: string, width: number) => {
    pen.strokeStyle = color;
    pen.lineWidth = width;
    pen.stroke(path);
  };
  const line = (points: readonly Point[], color: string, width: number) => {
    const path = new Path2D();
    for (const [x, y] of points) path.lineTo(x, y);
    draw(path, color, width);
  };
  const within = (path: Path2D, paint: () => void) => {
    pen.save();
    pen.clip(path);
    paint();
    pen.restore();
  };

  // The sea bed, then wet sand, then dry sand.
  pen.fillStyle = "#2b4a4c";
  pen.fillRect(0, 0, 1600, 1600);
  for (let i = 0; i < 260; i++)
    fill(circle(...scatter(i), 14 + (i % 5) * 7, 7 + (i % 4) * 3), i % 2 ? "#27434a" : "#31534f");
  const coast = outline(COAST);
  draw(coast, "#7d6a4c", 60);
  fill(coast, "#b0925f");
  within(coast, () => {
    draw(coast, "#96794f", 34);
    for (let i = 0; i < 900; i++) fill(circle(...scatter(i, 1), 2 + (i % 3)), i % 3 ? "#9b7f52" : "#c9ab76");
    for (let i = 0; i < 130; i++) {
      const [x, y] = scatter(i, 2);
      line(
        [
          [x, y],
          [x + 11, y - 5],
          [x + 22, y],
          [x + 33, y - 5],
        ],
        "#8d7148",
        2.4,
      );
    }
  });

  // Grass in the middle of the island, with a ragged edge.
  const lawn = outline([
    [330, 400],
    [640, 560],
    [700, 400],
    [900, 330],
    [1060, 330],
    [1090, 420],
    [1290, 400],
    [1330, 560],
    [1300, 800],
    [1330, 1000],
    [1400, 1090],
    [1330, 1220],
    [1200, 1260],
    [1090, 1400],
    [880, 1370],
    [640, 1370],
    [420, 1340],
    [250, 1240],
    [240, 1000],
    [230, 820],
    [225, 600],
    [250, 430],
  ]);
  draw(lawn, INK, 7);
  fill(lawn, "#3d5b3b");
  within(lawn, () => {
    for (let i = 0; i < 150; i++)
      fill(circle(...scatter(i, 3), 26 + (i % 5) * 9, 16 + (i % 4) * 6), i % 2 ? "#36523a" : "#486842");
    for (let i = 0; i < 620; i++) {
      const [x, y] = scatter(i, 4);
      line(
        [
          [x - 5, y - 8],
          [x, y],
          [x + 1, y - 11],
          [x + 1, y],
          [x + 7, y - 7],
        ],
        i % 3 ? "#2a4230" : "#5d7f4c",
        2,
      );
    }
  });

  // Rock on the hill and under the lighthouse: brown faces, lighter tops, short strokes down the slope.
  for (const [ring, face, top, spread] of [
    [HILL_TOP, "#5b4a45", "#6f6a4a", 118],
    [ROCK, "#4f4d57", "#77747a", 84],
  ] as const) {
    const shape = outline(ring);
    draw(shape, INK, spread + 8);
    draw(shape, face, spread);
    fill(shape, top);
    const middle = ring.reduce(([sx, sy], [x, y]) => [sx + x / ring.length, sy + y / ring.length] as const, [
      0, 0,
    ] as Point);
    ring.forEach(([x, y], i) => {
      const away = Math.hypot(x - middle[0], y - middle[1]);
      const [dx, dy] = [(x - middle[0]) / away, (y - middle[1]) / away];
      const reach = 16 + ((i * 7) % 5) * 7;
      line(
        [
          [x + dx * 4, y + dy * 4],
          [x + dx * reach + dy * 5, y + dy * reach - dx * 5],
        ],
        INK,
        3.4,
      );
      line(
        [
          [x + dx * 8 + dy * 9, y + dy * 8 - dx * 9],
          [x + dx * (reach + 4) + dy * 11, y + dy * (reach + 4) - dx * 11],
        ],
        "#8b7a6c",
        2.6,
      );
    });
    draw(shape, INK, 3);
  }

  // The lake, with a stone rim.
  const lake = circle(LAKE.x, LAKE.y, LAKE.rx + 6, LAKE.ry + 6);
  draw(lake, INK, 24);
  draw(lake, "#8e8c96", 16);
  pen.setLineDash([3, 22]);
  draw(lake, INK, 16);
  pen.setLineDash([]);
  fill(circle(LAKE.x, LAKE.y, LAKE.rx - 3, LAKE.ry - 3), "#2c5254");

  // Paths: ink, then paving, then stones or planks across.
  const paths = MAPS.pier.edges
    .filter(({ kind, from, to }) => kind === "path" && !DECKS.has(from) && !DECKS.has(to))
    .map(({ from, to }) => [getNode(from), getNode(to)] as const);
  const stroke = (color: string, width: number, thin: number) => {
    for (const [a, b] of paths) {
      const door = a.kind === "house" || b.kind === "house";
      line(
        [
          [a.x, a.y],
          [b.x, b.y],
        ],
        color,
        door ? thin : width,
      );
    }
  };
  stroke(INK, 74, 48);
  stroke("#8f7d6d", 64, 38);
  stroke("#a59380", 48, 26);
  for (const [a, b] of paths) {
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    const [dx, dy] = [(b.x - a.x) / length, (b.y - a.y) / length];
    const planks = a.y < 300 && b.y < 300;
    const wide = a.kind === "house" || b.kind === "house" ? 15 : 28;
    for (let step = 6; step < length; step += planks ? 11 : 15) {
      const row = Math.round(step / 15) % 2;
      const [x, y] = [a.x + dx * step, a.y + dy * step];
      if (planks)
        line(
          [
            [x - dy * wide, y + dx * wide],
            [x + dy * wide, y - dx * wide],
          ],
          "#5f4a3b",
          2.6,
        );
      else
        for (let across = -wide + 6 + row * 8; across < wide; across += 16) {
          line(
            [
              [x - dy * across, y + dx * across],
              [x - dy * (across + 8), y + dx * (across + 8)],
            ],
            "#75655a",
            3,
          );
        }
    }
  }

  // Painted plazas: a sunburst around the carousel, rings under the big top and the wheel.
  const burst = (x: number, y: number, radius: number, colors: readonly [string, string], parts: number) => {
    fill(circle(x, y, radius + 6), INK);
    for (let i = 0; i < parts; i++) {
      const slice = new Path2D();
      slice.moveTo(x, y);
      slice.arc(x, y, radius, (i / parts) * Math.PI * 2, ((i + 1) / parts) * Math.PI * 2);
      fill(slice, colors[i % 2]!);
    }
    draw(circle(x, y, radius * 0.86), INK, 3);
  };
  burst(800, 780, 112, ["#8f2f2c", "#cdb891"], 20);
  burst(980, 1130, 132, ["#2b6a6c", "#cdb891"], 24);
  burst(1125, 698, 76, ["#5b3f7a", "#cdb891"], 14);
  burst(500, 915, 62, ["#8f2f2c", "#b99a5a"], 12);

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
});
