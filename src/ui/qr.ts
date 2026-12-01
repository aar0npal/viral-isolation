/**
 * A QR code for short links: bytes only, version 4, error correction M. That holds 62 letters, enough for an
 * invitation, and every phone camera reads it.
 */
const SIZE = 33;
const DATA_WORDS = 64;
/** Two blocks of 32 data words, each with 18 words to repair it. */
const BLOCKS = 2;
const REPAIR_WORDS = 18;
export const MOST_BYTES = DATA_WORDS - 2;
/** Centre of the small square that tells a camera how the code is bent. */
const ALIGN = 26;

/* Arithmetic in GF(256), the field the repair words live in. */
const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i++) {
  EXP[i] = EXP[i + 255] = x;
  LOG[x] = i;
  x = x & 128 ? (x << 1) ^ 0x11d : x << 1;
}
const times = (a: number, b: number) => (a && b ? EXP[LOG[a]! + LOG[b]!]! : 0);

/** Highest power first, without the leading 1. */
const generator = [1];
for (let power = 0; power < REPAIR_WORDS; power++) {
  generator.push(0);
  for (let i = power + 1; i > 0; i--) generator[i]! ^= times(generator[i - 1]!, EXP[power]!);
}

function repairWords(data: readonly number[]): number[] {
  const rest = [...data, ...Array<number>(REPAIR_WORDS).fill(0)];
  for (let i = 0; i < data.length; i++) {
    const lead = rest[i]!;
    generator.forEach((value, k) => (rest[i + k]! ^= times(value, lead)));
  }
  return rest.slice(data.length);
}

/** Takes one word from each block in turn. */
const weave = (parts: number[][]) => parts[0]!.flatMap((_, i) => parts.map((part) => part[i]!));

/** The text as words, padded and with its repair words, in the order the code wants them. */
function wordsFor(text: string): number[] {
  const bytes = new TextEncoder().encode(text);
  if (bytes.length > MOST_BYTES) throw new Error("Too long for this QR code.");
  const bits = [0b0100, bytes.length, ...bytes]
    .map((value, i) => value.toString(2).padStart(i === 0 ? 4 : 8, "0"))
    .join("")
    .concat("0000");
  const data = Array.from({ length: Math.ceil(bits.length / 8) }, (_, i) =>
    Number.parseInt(bits.slice(i * 8, i * 8 + 8).padEnd(8, "0"), 2),
  );
  for (let i = 0; data.length < DATA_WORDS; i++) data.push(i % 2 ? 0x11 : 0xec);
  const length = DATA_WORDS / BLOCKS;
  const blocks = Array.from({ length: BLOCKS }, (_, i) => data.slice(i * length, (i + 1) * length));
  return [...weave(blocks), ...weave(blocks.map(repairWords))];
}

const MASKS: readonly ((row: number, col: number) => boolean)[] = [
  (r, c) => (r + c) % 2 === 0,
  (r) => r % 2 === 0,
  (_, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
  (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
  (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
];

/** Level M and the mask, with ten bits to repair them. */
function formatBits(mask: number): number {
  let rest = mask << 10;
  for (let i = 14; i >= 10; i--) if ((rest >> i) & 1) rest ^= 0x537 << (i - 10);
  return ((mask << 10) | rest) ^ 0x5412;
}

/** Rows of squares, true for black. */
export function qrCode(text: string): boolean[][] {
  const grid = Array.from({ length: SIZE }, () => Array<boolean>(SIZE).fill(false));
  /** Squares with a fixed job, which carry no data. */
  const fixed = Array.from({ length: SIZE }, () => Array<boolean>(SIZE).fill(false));
  const put = (row: number, col: number, on: boolean) => {
    if (row < 0 || col < 0 || row >= SIZE || col >= SIZE) return;
    grid[row]![col] = on;
    fixed[row]![col] = true;
  };
  const rings = (row: number, col: number, reach: number, white: readonly number[]) => {
    for (let r = -reach; r <= reach; r++)
      for (let c = -reach; c <= reach; c++) put(row + r, col + c, !white.includes(Math.max(Math.abs(r), Math.abs(c))));
  };
  for (let i = 8; i < SIZE - 8; i++) {
    put(6, i, i % 2 === 0);
    put(i, 6, i % 2 === 0);
  }
  for (const [row, col] of [
    [3, 3],
    [3, SIZE - 4],
    [SIZE - 4, 3],
  ] as const)
    rings(row, col, 4, [2, 4]);
  rings(ALIGN, ALIGN, 2, [1]);

  const writeFormat = (mask: number) => {
    const bits = formatBits(mask);
    for (let i = 0; i < 15; i++) {
      const on = ((bits >> i) & 1) === 1;
      // One copy goes around the first corner, the other is split between the two other corners.
      put(i < 6 ? i : i < 8 ? i + 1 : SIZE - 15 + i, 8, on);
      put(8, i < 8 ? SIZE - 1 - i : i === 8 ? 7 : 14 - i, on);
    }
    put(SIZE - 8, 8, true);
  };
  writeFormat(0);

  const bits = wordsFor(text)
    .map((word) => word.toString(2).padStart(8, "0"))
    .join("");
  // Two columns at a time from the right, up and down in turns, around the timing column.
  let at = 0;
  for (let pair = 0; pair < (SIZE - 1) / 2; pair++) {
    const right = SIZE - 1 - pair * 2 - (pair * 2 >= SIZE - 7 ? 1 : 0);
    for (let step = 0; step < SIZE; step++) {
      const row = pair % 2 ? step : SIZE - 1 - step;
      for (const col of [right, right - 1]) if (!fixed[row]![col]) grid[row]![col] = bits[at++] === "1";
    }
  }

  const masked = MASKS.map((mask, i) => {
    writeFormat(i);
    return grid.map((line, r) => line.map((on, c) => (fixed[r]![c] ? on : on !== mask(r, c))));
  });
  return masked.reduce((best, next) => (penalty(next) < penalty(best) ? next : best));
}

/** Cameras get lost in long lines, blocks and an uneven mix of black and white. */
function penalty(grid: readonly boolean[][]): number {
  let score = 0;
  const columns = grid.map((_, c) => grid.map((line) => line[c]!));
  for (const line of [...grid, ...columns]) {
    const text = line.map(Number).join("");
    for (const [run] of text.matchAll(/0{5,}|1{5,}/g)) score += run.length - 2;
    score += 40 * [...text.matchAll(/(?=10111010000|00001011101)/g)].length;
  }
  for (let r = 1; r < SIZE; r++)
    for (let c = 1; c < SIZE; c++) {
      const on = grid[r]![c];
      if (on === grid[r - 1]![c] && on === grid[r]![c - 1] && on === grid[r - 1]![c - 1]) score += 3;
    }
  const black = grid.flat().filter(Boolean).length / SIZE ** 2;
  return score + 10 * Math.floor(Math.abs(black - 0.5) * 20);
}
