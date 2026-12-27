import type { Link, NodeId } from "../board/board";
import { getNode, isExit, isShortcut, linksFrom, MAPS, rideTime } from "../board/board";
import { isWeapon } from "./items";
import type { ItemId } from "./items";
import type { GameState, Player, PlayerId, Survivor, Viral } from "./types";

/** The board this game is played on. */
export const mapOf = ({ rules }: Pick<GameState, "rules">) => MAPS[rules.map ?? "village"];

export const isSurvivor = (player: Player): player is Survivor => player.role === "survivor";
export const isViral = (player: Player): player is Viral => player.role === "viral";

export function getPlayer(state: GameState, id: PlayerId): Player {
  const player = state.players[id];
  if (!player) throw new Error(`Unknown player: ${id}`);
  return player;
}

export const currentPlayer = (state: GameState): Player => getPlayer(state, state.order[state.turn]!);

export const survivors = (state: GameState): Survivor[] =>
  state.order.map((id) => getPlayer(state, id)).filter(isSurvivor);

export function viral(state: GameState): Viral {
  const found = Object.values(state.players).find(isViral);
  if (!found) throw new Error("This game has no Viral.");
  return found;
}

/** Whether this player got what they wanted out of a finished game. */
export function hasWon({ phase, players }: Pick<GameState, "phase" | "players">, id: PlayerId): boolean {
  const player = players[id]!;
  return isViral(player) ? phase.kind === "over" && phase.winner === "viral" : player.escaped;
}

/** Still has a piece on the board. */
export const isActive = (player: Player) => isViral(player) || (!player.escaped && !player.dead);

export const playersAt = (state: GameState, node: NodeId): Player[] =>
  Object.values(state.players).filter((player) => player.pos === node && isActive(player));

export const obstacleAt = (state: GameState, node: NodeId) => state.obstacles.find((o) => o.node === node);

export const inHouse = (player: Player) => getNode(player.pos).kind === "house";

/** Everyone who may act right now. Usually one player; several when a bite can be blocked. */
export function actors(state: GameState): PlayerId[] {
  switch (state.phase.kind) {
    case "over":
      return [];
    case "defend":
      return state.phase.waiting;
    case "push":
      return [state.phase.by];
    default:
      return [state.order[state.turn]!];
  }
}

export function canBite(state: GameState, survivor: Survivor): boolean {
  if (!isActive(survivor)) return false;
  if (survivor.shielded || survivor.immuneRound === state.round) return false;
  return !survivor.infected || viral(state).skills.includes("apex");
}

/** Survivors the Viral can bite without moving. Only on its own turn. */
export function biteable(state: GameState): Survivor[] {
  const player = currentPlayer(state);
  if (!isViral(player)) return [];
  return playersAt(state, player.pos)
    .filter(isSurvivor)
    .filter((survivor) => canBite(state, survivor));
}

export const weaponsOf = (survivor: Survivor) => (survivor.infected ? [] : survivor.items.filter(isWeapon));

/** The infected only look for things in houses where the table lets them. */
export const mayEnter = ({ rules }: Pick<GameState, "rules">, survivor: Survivor) =>
  !survivor.infected || Boolean(rules.scavenger);

function canCross(state: GameState, player: Player, link: Link): boolean {
  const target = getNode(link.to);
  if (isViral(player)) {
    if (isExit(link.to)) return false;
    if (target.kind === "house") return player.skills.includes("apex");
    return !isShortcut(link.kind) || player.skills.includes("pathfinder");
  }
  if (link.reverse) return false;
  if (isExit(link.to)) return !player.infected && (state.gateOpen || player.keycards > 0);
  if (target.kind === "house") return mayEnter(state, player) && !player.visited.includes(target.house!);
  return true;
}

/** Nodes a player could step to from `from`, given the nodes already walked this turn. */
export const stepsFrom = (state: GameState, player: Player, from: NodeId, trail: readonly NodeId[]): Link[] =>
  linksFrom(from).filter((link) => !trail.includes(link.to) && canCross(state, player, link));

export function legalSteps(state: GameState): Link[] {
  if (state.phase.kind !== "moving" || state.phase.steps < 1) return [];
  const player = currentPlayer(state);
  return stepsFrom(state, player, player.pos, state.phase.trail);
}

/** Where the Viral can land when shoved `distance` nodes. Falls back to the furthest reachable nodes. */
export function pushTargets(state: GameState): NodeId[] {
  if (state.phase.kind !== "push") return [];
  const start = viral(state).pos;
  const byDistance: Set<NodeId>[] = Array.from({ length: state.phase.distance + 1 }, () => new Set<NodeId>());

  const walk = (node: NodeId, used: number, seen: NodeId[]) => {
    byDistance[used]!.add(node);
    if (used === byDistance.length - 1) return;
    for (const link of linksFrom(node)) {
      const blocked = link.reverse || isExit(link.to) || getNode(link.to).kind === "house" || seen.includes(link.to);
      if (blocked) continue;
      walk(link.to, link.cost === "drain" ? byDistance.length - 1 : used + 1, [...seen, link.to]);
    }
  };
  walk(start, 0, [start]);

  for (let d = byDistance.length - 1; d > 0; d--) {
    if (byDistance[d]!.size > 0) return [...byDistance[d]!];
  }
  return [start];
}

/** Neighbouring nodes the Viral may spit on. */
export function spitTargets(state: GameState): NodeId[] {
  const player = viral(state);
  return linksFrom(player.pos)
    .filter((link) => link.kind === "path" && getNode(link.to).kind !== "house")
    .filter((link) => playersAt(state, link.to).length === 0)
    .map((link) => link.to);
}

export const canSkip = (state: GameState) => state.round - currentPlayer(state).lastSkip >= 2;

/** Rounds from one sniff to the next. */
export const SNIFF_EVERY = 2;

/** Whether an infected survivor's nose is ready again. */
export const canSniff = (state: GameState, survivor: Survivor) =>
  survivor.infected &&
  Boolean(state.rules.scavenger) &&
  !state.scent &&
  state.round - (survivor.lastSniff ?? -SNIFF_EVERY) >= SNIFF_EVERY;

/** Survivors sharing a node with the current survivor. */
export function companions(state: GameState): Survivor[] {
  const player = currentPlayer(state);
  if (!isSurvivor(player)) return [];
  return playersAt(state, player.pos)
    .filter(isSurvivor)
    .filter((other) => other.id !== player.id);
}

export function cureTargets(state: GameState): Survivor[] {
  const player = currentPlayer(state);
  if (!isSurvivor(player) || player.infected || !player.items.includes("cure")) return [];
  return companions(state).filter((other) => other.infected);
}

/** Who an item can be aimed at. Empty for items that need no target. */
export function itemTargets(state: GameState, item: ItemId): Player[] {
  const player = currentPlayer(state);
  const others = Object.values(state.players).filter((other) => other.id !== player.id && isActive(other));
  if (item === "swapper") return inHouse(player) ? [] : others.filter((other) => !inHouse(other));
  if (item === "summoner") return inHouse(player) && state.rules.indoors === false ? [] : others.filter(isSurvivor);
  return [];
}

/** Whether the current survivor could play this card before rolling. */
export function canUse(state: GameState, item: ItemId): boolean {
  const player = currentPlayer(state);
  if (state.phase.kind !== "ready" || !isSurvivor(player) || player.infected || !player.items.includes(item)) {
    return false;
  }
  switch (item) {
    case "adrenaline":
      return !state.flags.adrenaline;
    case "food":
      return true;
    case "trap":
      return !inHouse(player) && !obstacleAt(state, player.pos);
    case "swapper":
    case "summoner":
      return itemTargets(state, item).length > 0;
    default:
      return false;
  }
}

export const viralDice = (player: Viral) => 2 + (player.skills.includes("agility") ? 1 : 0);

export function diceCount(state: GameState): number {
  const player = currentPlayer(state);
  const base = isViral(player) ? viralDice(player) : (player.infected ? 1 : 2) - (player.cramped ? 1 : 0);
  return Math.max(1, base + state.flags.extraDice);
}

/** Seconds until everybody who just boarded a ride is off again. The next bot waits that long. */
export const rideBetween = (before: GameState, after: GameState) =>
  Math.max(...Object.values(before.players).map(({ id, pos }) => rideTime(pos, after.players[id]!.pos)));
