import type { NodeId } from "../board/board";
import { getNode, linksFrom } from "../board/board";
import { drawEvent, NODE_EVENTS } from "./events";
import { HAND_LIMIT } from "./items";
import {
  canBite,
  companions,
  cureTargets,
  currentPlayer,
  getPlayer,
  inHouse,
  isActive,
  isSurvivor,
  isViral,
  legalSteps,
  playersAt,
  survivors,
  viral,
  weaponsOf,
} from "./queries";
import { randomInt } from "./rng";
import { ANNOUNCE_ROUND, freshFlags, keycardHouses } from "./setup";
import { POINTS_PER_INFECTION, POINTS_PER_TURN } from "./skills";
import type { GameState, LogEntry, ObstacleKind, Player, Survivor } from "./types";

/*
 * Everything here mutates a draft that `applyAction` has already cloned.
 * Nothing outside the engine folder should import this file.
 */

type NewLogEntry = LogEntry extends infer E ? (E extends LogEntry ? Omit<E, "id" | "round"> : never) : never;

/** Longer than any normal game, because medals and results look back to the first round. */
const LOG_LIMIT = 2000;

export function log(draft: GameState, entry: NewLogEntry) {
  draft.log.push({ ...entry, id: draft.nextLogId++, round: draft.round } as LogEntry);
  if (draft.log.length > LOG_LIMIT) draft.log.shift();
}

export function removeObstacle(draft: GameState, node: NodeId) {
  draft.obstacles = draft.obstacles.filter((o) => o.node !== node);
}

export function placeObstacle(draft: GameState, node: NodeId, kind: ObstacleKind) {
  removeObstacle(draft, node);
  if (kind === "vomit") draft.obstacles = draft.obstacles.filter((o) => o.kind !== "vomit");
  draft.obstacles.push({ node, kind });
}

/** Survivors win unless the Viral claims 3 of 4, or everyone in a smaller game. */
export function checkGameOver(draft: GameState): boolean {
  if (draft.phase.kind === "over") return true;
  const all = survivors(draft);
  if (all.some((s) => isActive(s) && !s.infected)) return false;
  const lost = all.filter((s) => s.infected || s.dead).length;
  const needed = Math.min(all.length, 3);
  const winner = lost >= needed ? "viral" : "survivors";
  draft.phase = { kind: "over", winner };
  log(draft, { type: "over", winner });
  return true;
}

export function infect(draft: GameState, victim: Survivor, by: "bite" | "vomit") {
  const hunter = viral(draft);
  const lethal = by === "bite" && hunter.skills.includes("apex");
  if (!victim.infected) {
    hunter.points += POINTS_PER_INFECTION;
    hunter.infections++;
  }
  victim.infected = true;
  if (lethal) {
    victim.dead = true;
    hunter.kills++;
    draft.discard.push(...victim.items);
    victim.items = [];
  }
  log(draft, { type: lethal ? "kill" : "infect", player: victim.id, by });
}

/** Bites with no chance to block, used when an event throws people together. */
function forcedBites(draft: GameState) {
  for (const survivor of playersAt(draft, viral(draft).pos).filter(isSurvivor)) {
    if (canBite(draft, survivor)) infect(draft, survivor, "bite");
  }
}

/** Starts a bite. Survivors holding a weapon get asked first. */
export function attack(draft: GameState, targets: Survivor[], steps: number, trail: NodeId[]) {
  draft.flags.attacked = true;
  const waiting = targets.filter((target) => weaponsOf(target).length > 0).map((target) => target.id);
  draft.phase = { kind: "defend", targets: targets.map((target) => target.id), waiting, steps, trail };
  if (waiting.length === 0) resolveBite(draft);
}

export function resolveBite(draft: GameState) {
  if (draft.phase.kind !== "defend") return;
  const { targets, trail } = draft.phase;
  for (const id of targets) infect(draft, getPlayer(draft, id) as Survivor, "bite");
  draft.phase = { kind: "moving", steps: 0, trail };
  settle(draft);
}

/** Ends the turn by itself once the mover has nothing left to decide. */
export function settle(draft: GameState) {
  if (checkGameOver(draft) || draft.phase.kind !== "moving") return;
  if (legalSteps(draft).length > 0) return;
  draft.phase.steps = 0;
  const player = currentPlayer(draft);
  const canGive = isSurvivor(player) && isActive(player) && player.items.length + player.keycards > 0;
  if (cureTargets(draft).length > 0 || (canGive && companions(draft).length > 0)) return;
  finishTurn(draft);
}

export function finishTurn(draft: GameState) {
  const player = currentPlayer(draft);
  const trail = draft.phase.kind === "moving" ? draft.phase.trail : [player.pos];
  if (trail.length > 1 && isActive(player) && draft.flags.cleanLanding && getNode(player.pos).kind === "event") {
    // Clear before the event so rain started now survives until the end of this player's next turn.
    if (draft.rain === player.id) draft.rain = null;
    nodeEvent(draft, player, trail[trail.length - 2]!);
  } else if (draft.rain === player.id) {
    draft.rain = null;
  }
  if (checkGameOver(draft)) return;
  if (isSurvivor(player) && isActive(player) && player.items.length > HAND_LIMIT) {
    draft.phase = { kind: "discard" };
    return;
  }
  passTurn(draft);
}

export function passTurn(draft: GameState) {
  for (const survivor of survivors(draft)) survivor.shielded = false;

  const player = currentPlayer(draft);
  // A Viral that did not roll leaves nothing to smell.
  if (isViral(player) && draft.scent) draft.scent = null;
  const again =
    isViral(player) &&
    draft.flags.attacked &&
    player.skills.includes("onslaught") &&
    draft.onslaughtRound !== draft.round;
  if (again) {
    draft.onslaughtRound = draft.round;
    restartTurn(draft);
    return;
  }

  do {
    // A player who left the board still ends the rain they started.
    if (draft.rain === draft.order[draft.turn] && !isActive(currentPlayer(draft))) draft.rain = null;
    draft.turn++;
    if (draft.turn === draft.order.length) {
      draft.turn = 0;
      startRound(draft);
    }
  } while (!isActive(currentPlayer(draft)));

  const next = currentPlayer(draft);
  if (isViral(next)) next.points += POINTS_PER_TURN * (draft.rules.fierce ? 2 : 1);
  restartTurn(draft);
}

/** A fresh turn for whoever is current: used normally, after a cure, and by Onslaught. */
export function restartTurn(draft: GameState) {
  draft.flags = freshFlags();
  draft.phase = { kind: "ready" };
  log(draft, { type: "turn", player: currentPlayer(draft).id });
}

function startRound(draft: GameState) {
  for (const survivor of survivors(draft)) {
    if (isActive(survivor) && !survivor.infected) survivor.cleanRounds++;
  }
  draft.round++;
  log(draft, { type: "round" });

  if (!draft.announced && draft.round === ANNOUNCE_ROUND[survivors(draft).length]) {
    draft.announced = true;
    log(draft, { type: "announce", houses: keycardHouses(draft.players) });
  }
}

function nodeEvent(draft: GameState, player: Player, cameFrom: NodeId) {
  if (draft.rules.calm) return;
  const event = drawEvent(draft, NODE_EVENTS);
  log(draft, { type: "event", player: player.id, event });
  switch (event) {
    case "boulder":
      dropObstacle(draft, "boulder", cameFrom, player.pos);
      break;
    case "tree": {
      const ahead = oppositeNode(player.pos, cameFrom);
      if (ahead) dropObstacle(draft, "tree", ahead, player.pos);
      break;
    }
    case "rain":
      draft.rain = player.id;
      break;
    case "earthquake":
      for (const other of Object.values(draft.players)) {
        if (!isActive(other) || !inHouse(other)) continue;
        const doors = linksFrom(other.pos);
        other.pos = doors[randomInt(draft, 0, doors.length - 1)]!.to;
      }
      forcedBites(draft);
      break;
  }
}

/** Falling debris shoves whoever is there onto the event node. */
function dropObstacle(draft: GameState, kind: "boulder" | "tree", node: NodeId, eventNode: NodeId) {
  if (getNode(node).kind === "house") return;
  for (const other of playersAt(draft, node)) other.pos = eventNode;
  placeObstacle(draft, node, kind);
  forcedBites(draft);
}

/** The path neighbour that carries on most directly from `from` through `node`. */
export function oppositeNode(node: NodeId, from: NodeId): NodeId | null {
  const here = getNode(node);
  const back = getNode(from);
  const heading = Math.atan2(here.y - back.y, here.x - back.x);
  let best: { to: NodeId; turn: number } | null = null;
  for (const link of linksFrom(node)) {
    const next = getNode(link.to);
    if (link.kind !== "path" || link.to === from || next.kind === "house") continue;
    const turn = Math.abs(Math.atan2(Math.sin(angle(here, next) - heading), Math.cos(angle(here, next) - heading)));
    if (!best || turn < best.turn) best = { to: link.to, turn };
  }
  return best?.to ?? null;
}

const angle = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.atan2(b.y - a.y, b.x - a.x);
