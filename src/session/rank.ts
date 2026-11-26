import type { GameRecord } from "./record";
import { CHAPTERS, starsFor } from "./story";

/** What the village calls you, and the points it takes. */
export const RANKS = [
  { name: "Newcomer", from: 0 },
  { name: "Scavenger", from: 5 },
  { name: "Runner", from: 15 },
  { name: "Lookout", from: 30 },
  { name: "Keyholder", from: 50 },
  { name: "Night watch", from: 80 },
  { name: "Gatekeeper", from: 120 },
  { name: "Legend", from: 170 },
] as const;

const WORTH = { game: 1, win: 2, medal: 3, star: 3, secret: 2 };

/** Points for games, wins, stars and secrets. A medal counts the first time only. */
export function points(record: GameRecord, secrets = 0): number {
  const medals = new Set(record.flatMap((game) => game.medals)).size;
  const stars = CHAPTERS.flatMap((chapter) => starsFor(chapter, record)).filter((star) => star.earned).length;
  const wins = record.filter((game) => game.won).length;
  return (
    record.length * WORTH.game + wins * WORTH.win + medals * WORTH.medal + stars * WORTH.star + secrets * WORTH.secret
  );
}

export interface Standing {
  name: string;
  /** 1 for a newcomer. */
  level: number;
  points: number;
  next: { name: string; from: number } | null;
  /** How far along the way to the next rank, from 0 to 1. */
  progress: number;
}

export function standing(total: number): Standing {
  const index = RANKS.findLastIndex((rank) => total >= rank.from);
  const { name, from } = RANKS[index]!;
  const next = RANKS[index + 1] ?? null;
  return { name, level: index + 1, points: total, next, progress: next ? (total - from) / (next.from - from) : 1 };
}
