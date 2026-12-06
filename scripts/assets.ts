/**
 * Turns the original art in `design/Assets` into web-sized WebP files in `public/`.
 * Run with `bun scripts/assets.ts`. The outputs are committed, so most people never need this.
 */
import { mkdir } from "node:fs/promises";
import sharp from "sharp";

const SOURCE = "design/Assets";

const CARDS = {
  adrenaline: "Adrenaline",
  back: "Back",
  bat: "Baseball Bat",
  cure: "Cure",
  food: "Food",
  keycard: "Keycard",
  pan: "Frying Pan",
  summoner: "Summoner",
  swapper: "Swapper",
  trap: "Trap",
};

const SKILLS = {
  acidReflux: "Acid Reflux",
  agility: "Agility",
  apex: "Apex",
  mindsEye: "Mind_s Eye",
  onslaught: "Onslaught",
  pathfinder: "Leaping",
  tank: "Tank",
};

const TOKENS = { boulder: "Boulder", rat: "Rat", trap: "Trap", tree: "Fallen Tree", vomit: "Acid" };

interface Job {
  from: string;
  to: string;
  width: number;
  quality?: number;
}

const batch = (folder: string, files: Record<string, string>, to: string, width: number): Job[] =>
  Object.entries(files).map(([id, file]) => ({
    from: `${SOURCE}/${folder}/${file}.png`,
    to: `public/${to}/${id}.webp`,
    width,
  }));

const pieces = Array.from({ length: 8 }, (_, i) => i + 1).flatMap((n): Job[] => [
  { from: `${SOURCE}/Pieces/Player ${n}.png`, to: `public/pieces/survivor-${n}.webp`, width: 256 },
  { from: `${SOURCE}/Pieces/Infected/Infected Player ${n}.png`, to: `public/pieces/infected-${n}.webp`, width: 256 },
]);

const jobs: Job[] = [
  { from: `${SOURCE}/Game Board/Map v8.png`, to: "public/board.webp", width: 2000, quality: 82 },
  // Behind the menu, while the village loads.
  { from: `${SOURCE}/Game Board/Map v8.png`, to: "public/board-small.webp", width: 720, quality: 62 },
  ...batch("Item Cards", CARDS, "cards", 420),
  ...batch("Viral Skills/Ver 2", SKILLS, "skills", 192),
  ...batch("Pieces/Items_Obstacles", TOKENS, "tokens", 160),
  ...pieces,
  ...[1, 2].map((n) => ({
    from: `${SOURCE}/Pieces/Viral ${n}.png`,
    to: `public/pieces/viral-${n}.webp`,
    width: 256,
  })),
];

await Promise.all(["cards", "skills", "tokens", "pieces"].map((dir) => mkdir(`public/${dir}`, { recursive: true })));
await Promise.all(
  jobs.map(({ from, to, width, quality = 86 }) =>
    sharp(from).resize({ width, withoutEnlargement: true }).webp({ quality }).toFile(to),
  ),
);
console.log(`Wrote ${jobs.length} images.`);
