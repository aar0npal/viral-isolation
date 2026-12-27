import type { BotLevel, HouseRules, Seat } from "../engine";
import { STANDARD } from "../engine";
import type { MedalInfo } from "./medals";
import { MEDALS } from "./medals";
import type { GameRecord } from "./record";
import type { Setup } from "./setup";

interface Chapter {
  id: string;
  title: string;
  /** What happened so far. Read before the game begins. */
  text: string;
  /** The side a person plays. */
  role: Seat["role"];
  survivors: 2 | 3 | 4;
  level: BotLevel;
  rules: HouseRules;
  seed: number;
  /** The village as it looks on this day, whatever the settings say. */
  day?: string;
  /** Winning is the first star. A medal each earns the other two. */
  goals: readonly [medal: string, medal: string];
}

/** One night in the village, told from both sides, and the winter after it. */
export const CHAPTERS: readonly Chapter[] = [
  {
    id: "alarm",
    title: "The alarm",
    text: "Mara wakes to a siren. The gate is shut, and something is moving in the square. The guard's radio still works: he reads out where the keycards are.",
    role: "survivor",
    survivors: 4,
    level: "relaxed",
    rules: { known: true, calm: true },
    seed: 1103,
    goals: ["first", "clean"],
  },
  {
    id: "ground",
    title: "Bad ground",
    text: "The radio goes quiet. From here on nobody knows where the keycards are, and the ground itself has begun to shake.",
    role: "survivor",
    survivors: 3,
    level: "relaxed",
    rules: {},
    seed: 2207,
    goals: ["first", "everyone"],
  },
  {
    id: "hunger",
    title: "Hunger",
    text: "You are not Mara any more. You are cold, you are fast, and you have not eaten since Tuesday. Two of them just left their house.",
    role: "viral",
    survivors: 2,
    level: "relaxed",
    rules: {},
    seed: 3301,
    goals: ["outbreak", "swift"],
  },
  {
    id: "power",
    title: "Power cut",
    text: "Every lamp in the village dies at once. You will see it when it is close. It will see you long before that.",
    role: "survivor",
    survivors: 4,
    level: "sharp",
    rules: { dark: true },
    seed: 4409,
    goals: ["clean", "courier"],
  },
  {
    id: "shelves",
    title: "Empty shelves",
    text: "Others searched these houses before you. Whatever they left behind has to last until morning.",
    role: "survivor",
    survivors: 3,
    level: "sharp",
    rules: { scarce: true },
    seed: 5501,
    goals: ["runner", "first"],
  },
  {
    id: "pack",
    title: "The pack",
    text: "Four of them this time, and they know what you are. They carry bats. Grow stronger, and do it quickly.",
    role: "viral",
    survivors: 4,
    level: "sharp",
    rules: { fierce: true },
    seed: 6607,
    goals: ["evolved", "outbreak"],
  },
  {
    id: "clever",
    title: "It learns",
    text: "It waits at the doors now. It remembers which houses you have not searched. Stay together, or do not stay at all.",
    role: "survivor",
    survivors: 4,
    level: "ruthless",
    rules: {},
    seed: 7703,
    goals: ["batter", "everyone"],
  },
  {
    id: "dawn",
    title: "Before dawn",
    text: "One hour of night is left. No light, no food, and the thing in the square is changing faster than ever. The gate is just up the wall.",
    role: "survivor",
    survivors: 4,
    level: "ruthless",
    rules: { dark: true, scarce: true, fierce: true },
    seed: 8807,
    goals: ["medic", "clean"],
  },
  {
    id: "snow",
    title: "First snow",
    text: "December. The village has stood empty for months, and you came back for what you left behind. Then the gate fell shut. There are tracks in the snow, and they are not the cat's.",
    role: "survivor",
    survivors: 4,
    level: "sharp",
    rules: { scarce: true, fierce: true },
    seed: 9901,
    day: "2026-12-24",
    goals: ["burglar", "everyone"],
  },
];

const CAST = [
  ["Mara", 7],
  ["Theo", 5],
  ["Ines", 1],
  ["Cole", 8],
] as const;

export const findChapter = (id: string | undefined) => CHAPTERS.find((chapter) => chapter.id === id);

/** Everybody plays a chapter with the same village and the same dice. */
export function chapterSetup({ id, role, survivors, level, rules, seed }: Chapter): Setup {
  const seats = CAST.slice(0, survivors).map(([name, look], i): Seat => ({
    id: `s${i + 1}`,
    name,
    role: "survivor",
    look,
    bot: role === "viral" || i > 0,
  }));
  return {
    seats: [...seats, { id: "viral", name: "The Viral", role: "viral", look: 2, bot: role !== "viral" }],
    seed,
    level,
    rules: { ...STANDARD, ...rules },
    chapter: id,
  };
}

const medalNamed = (id: string): MedalInfo => MEDALS.find((medal) => medal.id === id)!;

export interface Star {
  goal: string;
  earned: boolean;
}

/** The three stars of a chapter. Each one stays earned, in whichever try it was. */
export function starsFor({ id, role, goals }: Chapter, record: GameRecord): Star[] {
  const tries = record.filter((game) => game.chapter === id);
  return [
    { goal: role === "viral" ? "Win as the Viral." : "Escape.", earned: tries.some((game) => game.won) },
    ...goals.map((medal) => ({
      goal: medalNamed(medal).about,
      earned: tries.some((game) => game.medals.includes(medal)),
    })),
  ];
}

/** A chapter opens once the one before it has been played to its end, won or lost. */
export const isOpen = (index: number, record: GameRecord) =>
  index === 0 || record.some((game) => game.chapter === CHAPTERS[index - 1]!.id);
