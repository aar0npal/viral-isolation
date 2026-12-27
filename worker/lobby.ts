import type { BotLevel, GameState, HouseRules, Seat } from "../src/engine";
import { hasWon, MAX_SURVIVORS, MIN_SURVIVORS } from "../src/engine";
import type { ClientMessage, LobbyState, OpenTable, TimeLimit } from "../src/session/protocol";
import type { VillageLook } from "../src/session/villages";
import { LOOKS, NAME_LENGTH } from "../src/session/protocol";

/** Lobby rules, free of any Workers API so they run in plain unit tests. */

export interface RoomSeat extends Seat {
  /** Secret that proves a returning browser owns this seat. Null for bots. */
  token: string | null;
  wins: number;
}

export interface Lobby {
  code: string;
  host: string | null;
  seats: RoomSeat[];
  rules: HouseRules;
  level: BotLevel;
  limit: TimeLimit;
  open: boolean;
  village: VillageLook;
  again: string[];
}

export class LobbyError extends Error {
  override name = "LobbyError";
}

const BOT_NAMES = ["Rook", "Moth", "Cinder", "Wren", "Bramble", "Flint"];

export const createLobby = (code: string): Lobby => ({
  code,
  host: null,
  seats: [],
  rules: {},
  level: "sharp",
  limit: 120,
  open: false,
  village: "plain",
  again: [],
});

const count = (lobby: Lobby, role: Seat["role"]) => lobby.seats.filter((seat) => seat.role === role).length;

function freeRole(lobby: Lobby, first: Seat["role"]): Seat["role"] {
  const open = { survivor: count(lobby, "survivor") < MAX_SURVIVORS, viral: count(lobby, "viral") < 1 };
  const second = first === "survivor" ? "viral" : "survivor";
  if (open[first]) return first;
  if (open[second]) return second;
  throw new LobbyError("This room is full.");
}

function freeLook(lobby: Lobby, role: Seat["role"]): number {
  const used = new Set(lobby.seats.filter((seat) => seat.role === role).map((seat) => seat.look));
  for (let look = 1; look <= LOOKS[role]; look++) if (!used.has(look)) return look;
  return 1;
}

function uniqueName(lobby: Lobby, wanted: string, except?: string): string {
  const taken = new Set(lobby.seats.filter((seat) => seat.id !== except).map((seat) => seat.name.toLowerCase()));
  if (!taken.has(wanted.toLowerCase())) return wanted;
  for (let n = 2; ; n++) {
    const suffix = ` ${n}`;
    const name = wanted.slice(0, NAME_LENGTH - suffix.length) + suffix;
    if (!taken.has(name.toLowerCase())) return name;
  }
}

export function addPerson(lobby: Lobby, name: string, id: string, token: string): RoomSeat {
  const role = freeRole(lobby, "survivor");
  const seat = { id, token, wins: 0, bot: false, role, look: freeLook(lobby, role), name: uniqueName(lobby, name) };
  lobby.seats.push(seat);
  lobby.host ??= id;
  return seat;
}

function requireHost(lobby: Lobby, by: string) {
  if (lobby.host !== by) throw new LobbyError("Only the host can do that.");
}

export function addBot(lobby: Lobby, by: string, id: string) {
  requireHost(lobby, by);
  const role = freeRole(lobby, "viral");
  const spare = BOT_NAMES.find((name) => !lobby.seats.some((seat) => seat.name === name)) ?? "Bot";
  lobby.seats.push({
    id,
    token: null,
    wins: 0,
    bot: true,
    role,
    look: freeLook(lobby, role),
    name: uniqueName(lobby, spare),
  });
}

/** Takes a bot or a person off the table. Hosts leave by themselves. */
export function removeSeat(lobby: Lobby, by: string, id: string) {
  requireHost(lobby, by);
  if (id === by) throw new LobbyError("Use “Leave” to go yourself.");
  lobby.seats = lobby.seats.filter((seat) => seat.id !== id);
}

export function pick(lobby: Lobby, by: string, change: Extract<ClientMessage, { type: "pick" }>) {
  const seat = lobby.seats.find((other) => other.id === (change.seat ?? by));
  if (!seat) throw new LobbyError("That seat is gone.");
  if (seat.id !== by) {
    requireHost(lobby, by);
    if (!seat.bot) throw new LobbyError("You can only edit your own seat and bots.");
  }

  if (change.role && change.role !== seat.role) changeRole(lobby, seat, change.role);
  if (change.look && change.look !== seat.look) {
    if (change.look > LOOKS[seat.role]) throw new LobbyError("Pick another character.");
    const owner = lobby.seats.find((other) => other.role === seat.role && other.look === change.look);
    // Bots give up their character; people keep theirs.
    if (owner && !owner.bot) throw new LobbyError(`${owner.name} already picked that character.`);
    if (owner) owner.look = seat.look;
    seat.look = change.look;
  }
  if (change.hat !== undefined) seat.hat = change.hat ?? undefined;
  if (change.name) seat.name = uniqueName(lobby, change.name, seat.id);
}

/** Changes how the table plays. */
export function setTable(
  lobby: Lobby,
  by: string,
  { rules, level, limit, open, village }: Extract<ClientMessage, { type: "table" }>,
) {
  requireHost(lobby, by);
  if (rules) lobby.rules = rules;
  if (level) lobby.level = level;
  if (limit !== undefined) lobby.limit = limit;
  if (open !== undefined) lobby.open = open;
  if (village) lobby.village = village;
}

function changeRole(lobby: Lobby, seat: RoomSeat, role: Seat["role"]) {
  const limit = role === "viral" ? 1 : MAX_SURVIVORS;
  if (count(lobby, role) >= limit) {
    const bot = lobby.seats.find((other) => other.role === role && other.bot);
    if (!bot) throw new LobbyError(role === "viral" ? "Someone else is the Viral." : "The survivors are full.");
    // Trade places with a bot.
    [bot.role, bot.look, seat.role, seat.look] = [seat.role, seat.look, bot.role, bot.look];
    return;
  }
  const look = freeLook(lobby, role);
  seat.role = role;
  seat.look = look;
}

/** Frees a seat in the lobby. Passes host duty on if needed. */
export function removePerson(lobby: Lobby, id: string) {
  lobby.seats = lobby.seats.filter((seat) => seat.id !== id);
  passHost(lobby, id);
}

/** Hands host duty to another person, preferring someone who is connected. */
export function passHost(lobby: Lobby, from: string, isConnected: (id: string) => boolean = () => true) {
  if (lobby.host !== from) return;
  const people = lobby.seats.filter((seat) => !seat.bot && seat.id !== from);
  lobby.host = (people.find((seat) => isConnected(seat.id)) ?? people[0])?.id ?? null;
}

/** Checks the table is ready and returns clean seats for `createGame`. */
export function seatsToStart(lobby: Lobby, by: string): Seat[] {
  requireHost(lobby, by);
  if (count(lobby, "viral") !== 1) throw new LobbyError("Someone has to be the Viral. Add a bot to fill the seat.");
  if (count(lobby, "survivor") < MIN_SURVIVORS) {
    throw new LobbyError(`You need at least ${MIN_SURVIVORS} survivors. Add bots to fill seats.`);
  }
  return lobby.seats.map(({ token: _, wins: __, ...seat }) => seat);
}

/** Adds a finished game to the score of the table. */
export function countWins(lobby: Lobby, state: GameState) {
  for (const seat of lobby.seats) if (hasWon(state, seat.id)) seat.wins++;
}

/** How this room looks to strangers. Null when they should not see it. */
export function listing(lobby: Lobby, started: boolean): OpenTable | null {
  const people = lobby.seats.filter((seat) => !seat.bot).length;
  const seats = MAX_SURVIVORS + 1 - lobby.seats.length;
  return lobby.open && !started && people > 0 && seats > 0 ? { code: lobby.code, people, seats } : null;
}

/** What everyone in the room may see. Tokens never leave the server except to their owner. */
export const publicLobby = (
  lobby: Lobby,
  { started, watching, isConnected }: { started: boolean; watching: number; isConnected: (id: string) => boolean },
): LobbyState => ({
  code: lobby.code,
  host: lobby.host,
  started,
  watching,
  rules: lobby.rules,
  level: lobby.level,
  limit: lobby.limit,
  open: lobby.open,
  // Rooms from before this choice existed do not have one.
  village: lobby.village ?? "plain",
  again: lobby.again,
  seats: lobby.seats.map(({ token: _, ...seat }) => ({ ...seat, connected: seat.bot || isConnected(seat.id) })),
});
