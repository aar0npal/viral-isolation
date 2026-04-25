import * as z from "zod";
import type { EventId, SkillId } from "../engine";
import {
  ANNOUNCE_ROUND,
  canLearn,
  drawEvent,
  EVENT_INFO,
  MAX_SURVIVORS,
  MIN_SURVIVORS,
  NODE_EVENTS,
  POINTS_PER_INFECTION,
  POINTS_PER_TURN,
  SKILL_COST,
  SKILL_IDS,
  SKILLS,
  stockHouses,
  SURVIVOR_EVENTS,
  VIRAL_EVENTS,
} from "../engine";
import { randomInt, shuffle } from "../engine/rng";

/*
 * Keeps score for a game played on the physical board. It tracks only what the board cannot:
 * turn order, hidden keycards, house stock, skill points and random events.
 */

const count = z.number().int().min(0);
const houseNumber = z.number().int().min(1).max(17);

const survivorSchema = z.object({
  id: z.string(),
  name: z.string(),
  /** Which wooden piece they play. Older saves have none. */
  look: z.number().int().min(1).max(8).default(1),
  keycardHouse: houseNumber,
  hasKeycard: z.boolean(),
  searched: z.array(houseNumber),
  status: z.enum(["healthy", "infected", "escaped", "dead"]),
  cures: count,
  cleanRounds: count,
});

/** The latest thing the table should read. */
const resultSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("house"), house: houseNumber, found: z.enum(["keycard", "item", "nothing"]) }),
  z.object({ kind: z.literal("event"), event: z.string() }),
  z.object({ kind: z.literal("announce") }),
]);

export const companionSchema = z
  .object({
    rng: z.number().int(),
    round: z.number().int().min(1),
    turn: count,
    /** Survivor ids in random order, then `VIRAL`. */
    order: z.array(z.string()).min(3),
    survivors: z.array(survivorSchema).min(MIN_SURVIVORS).max(MAX_SURVIVORS),
    viral: z.object({
      name: z.string(),
      points: count,
      skills: z.array(z.enum(SKILL_IDS)),
      infections: count,
      kills: count,
    }),
    houses: z.array(count).length(17),
    result: resultSchema.nullable(),
    /** What happened so far, oldest first. It leaves out every secret. */
    diary: z.array(z.object({ round: z.number(), text: z.string() })).default([]),
    winner: z.enum(["survivors", "viral"]).nullable(),
  })
  .refine((game) => game.turn < game.order.length, "Turn is outside the turn order.")
  .refine(
    (game) => game.order.every((id) => id === VIRAL || game.survivors.some((s) => s.id === id)),
    "Turn order names an unknown player.",
  );

export type CompanionGame = z.infer<typeof companionSchema>;
export type CompanionSurvivor = CompanionGame["survivors"][number];
export type EventTable = "survivor" | "viral" | "node";

export type CompanionAction =
  | { type: "end-turn" }
  | { type: "search"; house: number }
  | { type: "infect" | "kill" | "escape" | "cure"; id: string }
  | { type: "learn"; skill: SkillId }
  | { type: "draw"; table: EventTable };

export const VIRAL = "viral";

export type Guest = Pick<CompanionSurvivor, "name" | "look">;

export function startCompanion(guests: readonly Guest[], viralName: string, seed: number): CompanionGame {
  const rng = { rng: seed | 0 };
  const survivors = guests.map(
    ({ name, look }, i): CompanionSurvivor => ({
      id: `survivor-${i + 1}`,
      name,
      look,
      keycardHouse: randomInt(rng, 1, 17),
      hasKeycard: false,
      searched: [],
      status: "healthy",
      cures: 0,
      cleanRounds: 0,
    }),
  );
  const order = [
    ...shuffle(
      rng,
      survivors.map((s) => s.id),
    ),
    VIRAL,
  ];
  const houses = stockHouses(rng);
  return {
    rng: rng.rng,
    round: 1,
    turn: 0,
    order,
    survivors,
    viral: { name: viralName, points: 0, skills: [], infections: 0, kills: 0 },
    houses,
    result: null,
    diary: [],
    winner: null,
  };
}

export const onBoard = (survivor: CompanionSurvivor) => survivor.status === "healthy" || survivor.status === "infected";

/** The survivor whose turn it is, or null on the Viral's turn. */
export const currentSurvivor = (game: CompanionGame) =>
  game.survivors.find((s) => s.id === game.order[game.turn]) ?? null;

const updateSurvivor = (game: CompanionGame, id: string, patch: Partial<CompanionSurvivor>): CompanionGame => ({
  ...game,
  survivors: game.survivors.map((s) => (s.id === id ? { ...s, ...patch } : s)),
});

/** Never changes `game`. Actions that make no sense return it untouched. */
export function companionReducer(game: CompanionGame, action: CompanionAction): CompanionGame {
  if (game.winner) return game;
  const next = apply({ ...game, result: null }, action);
  if (!next) return game;
  const text = tell(game, action, next);
  return settle(text ? { ...next, diary: [...next.diary, { round: game.round, text }] } : next);
}

/** One line for the diary. Null for things the table should keep to itself, or that nobody will look up. */
function tell(game: CompanionGame, action: CompanionAction, next: CompanionGame): string | null {
  const who = currentSurvivor(game)?.name ?? game.viral.name;
  switch (action.type) {
    case "end-turn":
      return null;
    case "search":
      return `${who} searched house ${action.house}`;
    case "learn":
      return `${who} learned ${SKILLS[action.skill].name}`;
    case "draw":
      return next.result?.kind === "event" ? `${who} drew ${EVENT_INFO[next.result.event as EventId].name}` : null;
    default: {
      const target = game.survivors.find((s) => s.id === action.id)!.name;
      if (action.type === "cure") return `${who} cured ${target}`;
      return `${target} ${{ infect: "was infected", kill: "was killed", escape: "escaped" }[action.type]}`;
    }
  }
}

function apply(game: CompanionGame, action: CompanionAction): CompanionGame | null {
  switch (action.type) {
    case "end-turn":
      return endTurn(game);
    case "search":
      return search(game, action.house);
    case "learn": {
      const { viral } = game;
      if (currentSurvivor(game) || !canLearn(action.skill, viral.skills, viral.points)) return null;
      const skills = [...viral.skills, action.skill];
      return { ...game, viral: { ...viral, skills, points: viral.points - SKILL_COST } };
    }
    case "draw": {
      const rng = { rng: game.rng };
      const event = draw(rng, action.table);
      return { ...game, rng: rng.rng, result: { kind: "event", event } };
    }
    default: {
      const target = game.survivors.find((s) => s.id === action.id);
      return target ? changeStatus(game, target, action.type) : null;
    }
  }
}

function draw(rng: { rng: number }, table: EventTable): EventId {
  if (table === "node") return drawEvent(rng, NODE_EVENTS);
  return table === "viral" ? drawEvent(rng, VIRAL_EVENTS) : drawEvent(rng, SURVIVOR_EVENTS);
}

function search(game: CompanionGame, house: number): CompanionGame | null {
  const survivor = currentSurvivor(game);
  if (!survivor || survivor.status !== "healthy" || survivor.searched.includes(house)) return null;
  const searched = [...survivor.searched, house];
  if (survivor.keycardHouse === house) {
    const found = updateSurvivor(game, survivor.id, { searched, hasKeycard: true });
    return { ...found, result: { kind: "house", house, found: "keycard" } };
  }
  const stocked = (game.houses[house - 1] ?? 0) > 0;
  return {
    ...updateSurvivor(game, survivor.id, { searched }),
    houses: game.houses.map((items, i) => (i === house - 1 && stocked ? items - 1 : items)),
    result: { kind: "house", house, found: stocked ? "item" : "nothing" },
  };
}

function changeStatus(
  game: CompanionGame,
  target: CompanionSurvivor,
  change: "infect" | "kill" | "escape" | "cure",
): CompanionGame | null {
  const { viral } = game;
  switch (change) {
    case "infect": {
      if (target.status !== "healthy") return null;
      const infected = { ...viral, points: viral.points + POINTS_PER_INFECTION, infections: viral.infections + 1 };
      return { ...updateSurvivor(game, target.id, { status: "infected" }), viral: infected };
    }
    case "kill": {
      if (!onBoard(target) || !viral.skills.includes("apex")) return null;
      const fresh = target.status === "healthy";
      return {
        ...updateSurvivor(game, target.id, { status: "dead" }),
        viral: {
          ...viral,
          points: viral.points + (fresh ? POINTS_PER_INFECTION : 0),
          infections: viral.infections + (fresh ? 1 : 0),
          kills: viral.kills + 1,
        },
      };
    }
    case "cure": {
      const healer = currentSurvivor(game);
      if (target.status !== "infected" || healer?.status !== "healthy") return null;
      const healed = updateSurvivor(game, target.id, { status: "healthy" });
      return updateSurvivor(healed, healer.id, { cures: healer.cures + 1 });
    }
    case "escape":
      return target.status === "healthy" ? updateSurvivor(game, target.id, { status: "escaped" }) : null;
  }
}

function endTurn(game: CompanionGame): CompanionGame {
  let { turn, round, survivors, result } = game;
  const gone = (id: string) => survivors.some((s) => s.id === id && !onBoard(s));
  do {
    turn++;
    if (turn === game.order.length) {
      turn = 0;
      round++;
      survivors = survivors.map((s) => (s.status === "healthy" ? { ...s, cleanRounds: s.cleanRounds + 1 } : s));
      if (round === ANNOUNCE_ROUND[survivors.length]) result = { kind: "announce" };
    }
  } while (gone(game.order[turn]!));
  const viral =
    game.order[turn] === VIRAL ? { ...game.viral, points: game.viral.points + POINTS_PER_TURN } : game.viral;
  return { ...game, turn, round, survivors, viral, result };
}

/** Ends the game, or moves on when the current survivor has just left the board. */
function settle(game: CompanionGame): CompanionGame {
  if (!game.survivors.some((s) => s.status === "healthy")) {
    const lost = game.survivors.filter((s) => s.status !== "escaped").length;
    return { ...game, winner: lost >= Math.min(game.survivors.length, 3) ? "viral" : "survivors" };
  }
  const current = currentSurvivor(game);
  return current && !onBoard(current) ? endTurn(game) : game;
}
