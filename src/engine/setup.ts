import { HOUSE_COUNT } from "../board/board";
import { buildDeck } from "./items";
import { mapOf } from "./queries";
import type { RngHolder } from "./rng";
import { randomInt, shuffle } from "./rng";
import type { GameState, HouseRules, LogEntry, Player, PlayerId, TurnFlags } from "./types";

export interface Seat {
  id: PlayerId;
  name: string;
  role: "survivor" | "viral";
  look: number;
  hat?: string | undefined;
  bot: boolean;
}

export const MIN_SURVIVORS = 2;
export const MAX_SURVIVORS = 4;
const TOTAL_ITEMS = 50;
const SCARCE_ITEMS = 28;
const HOUSE_CAPACITY = 4;

/** How a new game plays unless somebody changes it. Games from before a rule was added do not have it. */
export const STANDARD: HouseRules = { scavenger: true };

/** Round when every keycard location is read out, by number of survivors. */
export const ANNOUNCE_ROUND: Record<number, number> = { 2: 4, 3: 7, 4: 10 };

export const freshFlags = (): TurnFlags => ({
  adrenaline: false,
  extraDice: 0,
  peeked: null,
  spat: false,
  tanked: false,
  attacked: false,
  cleanLanding: false,
});

/** Every house starts with at least one item, and never more than four. */
export function stockHouses(rng: RngHolder, total = TOTAL_ITEMS): number[] {
  const houses = Array<number>(HOUSE_COUNT).fill(1);
  for (let left = total - HOUSE_COUNT; left > 0; left--) {
    const open = houses.flatMap((count, i) => (count < HOUSE_CAPACITY ? [i] : []));
    houses[open[randomInt(rng, 0, open.length - 1)]!]!++;
  }
  return houses;
}

export function createGame(seats: readonly Seat[], seed: number, rules: HouseRules = {}): GameState {
  const survivors = seats.filter((seat) => seat.role === "survivor");
  const virals = seats.filter((seat) => seat.role === "viral");
  if (virals.length !== 1) throw new Error("A game needs exactly one Viral.");
  if (survivors.length < MIN_SURVIVORS || survivors.length > MAX_SURVIVORS) {
    throw new Error(`A game needs ${MIN_SURVIVORS} to ${MAX_SURVIVORS} survivors.`);
  }
  if (new Set(seats.map((seat) => seat.id)).size !== seats.length) throw new Error("Player ids must be unique.");

  const rng: RngHolder = { rng: seed | 0 };
  const { survivorSpawns, viralSpawn } = mapOf({ rules });
  const spawns = shuffle(rng, survivorSpawns);
  const players: Record<PlayerId, Player> = {};

  survivors.forEach(({ id, name, look, hat, bot }, i) => {
    players[id] = {
      id,
      name,
      look,
      ...(hat && { hat }),
      bot,
      role: "survivor",
      pos: spawns[i]!,
      lastSkip: -1,
      items: [],
      keycards: 0,
      keycardHouse: randomInt(rng, 1, HOUSE_COUNT),
      visited: [],
      infected: false,
      escaped: false,
      dead: false,
      immuneRound: 0,
      shielded: false,
      cramped: false,
      cures: 0,
      cleanRounds: 0,
    };
  });

  const viral = virals[0]!;
  players[viral.id] = {
    id: viral.id,
    name: viral.name,
    look: viral.look,
    ...(viral.hat && { hat: viral.hat }),
    bot: viral.bot,
    role: "viral",
    pos: viralSpawn,
    lastSkip: -1,
    points: 0,
    skills: [],
    rats: 0,
    infections: 0,
    kills: 0,
  };

  // The Viral always goes last.
  const order = [
    ...shuffle(
      rng,
      survivors.map((seat) => seat.id),
    ),
    viral.id,
  ];
  const houses = stockHouses(rng, rules.scarce ? SCARCE_ITEMS : TOTAL_ITEMS);
  const deck = shuffle(rng, buildDeck());

  const log: LogEntry[] = [{ id: 1, round: 1, type: "round" }];
  if (rules.known) log.push({ id: 2, round: 1, type: "announce", houses: keycardHouses(players) });
  log.push({ id: log.length + 1, round: 1, type: "turn", player: order[0]! });

  return {
    rules,
    rng: rng.rng,
    round: 1,
    turn: 0,
    order,
    players,
    houses,
    deck,
    discard: [],
    obstacles: [],
    gateOpen: false,
    rain: null,
    phase: { kind: "ready" },
    flags: freshFlags(),
    onslaughtRound: 0,
    announced: Boolean(rules.known),
    sighting: { at: viralSpawn, now: false },
    log,
    nextLogId: log.length + 1,
  };
}

/** Where each survivor's keycard is, ready to be read out. */
export const keycardHouses = (players: GameState["players"]) =>
  Object.values(players)
    .filter((player) => player.role === "survivor")
    .map(({ id, keycardHouse }) => ({ player: id, house: keycardHouse }));
