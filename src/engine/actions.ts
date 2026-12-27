import { lookAround } from "./darkness";
import type { NodeId } from "../board/board";
import { getNode, isExit } from "../board/board";
import { drawEvent, SURVIVOR_EVENTS, VIRAL_EVENTS } from "./events";
import type { ItemId } from "./items";
import { HAND_LIMIT, isWeapon, PUSH } from "./items";
import {
  actors,
  biteable,
  canBite,
  canSkip,
  canSniff,
  canUse,
  companions,
  cureTargets,
  currentPlayer,
  diceCount,
  getPlayer,
  isActive,
  isSurvivor,
  isViral,
  itemTargets,
  legalSteps,
  obstacleAt,
  playersAt,
  pushTargets,
  spitTargets,
  viral,
  viralDice,
} from "./queries";
import { randomInt, rollDie, shuffle } from "./rng";
import { canLearn, SKILL_COST } from "./skills";
import {
  attack,
  finishTurn,
  infect,
  log,
  passTurn,
  placeObstacle,
  removeObstacle,
  resolveBite,
  restartTurn,
  settle,
} from "./turn";
import type { Action, Find, GameState, PlayerId, Survivor, Viral } from "./types";
import { RuleError } from "./types";

function rule(condition: unknown, message: string): asserts condition {
  if (!condition) throw new RuleError(message);
}

/**
 * The whole game in one pure function: the browser, the bots and the server all call it.
 * Throws `RuleError` for illegal moves and never touches `state`.
 */
export function applyAction(state: GameState, by: PlayerId, action: Action): GameState {
  rule(state.phase.kind !== "over", "The game is over.");
  rule(actors(state).includes(by), "It is not your turn.");
  // Log entries never change, so the copy can share them. Copying them all made long games slow.
  const draft: GameState = { ...structuredClone({ ...state, log: [] }), log: [...state.log] };
  perform(draft, by, action);
  lookAround(draft);
  return draft;
}

function perform(draft: GameState, by: PlayerId, action: Action) {
  switch (action.type) {
    case "learn": {
      const player = readyViral(draft);
      rule(canLearn(action.skill, player.skills, player.points), "You cannot learn that skill yet.");
      player.points -= SKILL_COST;
      player.skills.push(action.skill);
      return log(draft, { type: "skill", player: player.id, skill: action.skill });
    }
    case "peek": {
      const player = readyViral(draft);
      const target = getPlayer(draft, action.target);
      rule(player.skills.includes("mindsEye") && !draft.flags.peeked, "Mind's Eye is not ready.");
      rule(isSurvivor(target) && isActive(target), "Pick a survivor who is still on the board.");
      draft.flags.peeked = target.id;
      return;
    }
    case "spit": {
      const player = readyViral(draft);
      rule(player.skills.includes("acidReflux") && !draft.flags.spat, "Acid Reflux is not ready.");
      rule(spitTargets(draft).includes(action.node), "You can only spit on an empty neighbouring node.");
      draft.flags.spat = true;
      return placeObstacle(draft, action.node, "vomit");
    }
    case "eat-rat": {
      const player = readyViral(draft);
      rule(player.rats > 0, "You have no rats.");
      player.rats--;
      draft.flags.extraDice++;
      return;
    }
    case "use":
      return playItem(draft, action.item, action.target);
    case "give":
      return give(draft, action.target, action.what);
    case "cure":
      return cure(draft, action.target);
    case "sniff":
      return sniff(draft);
    case "roll":
      return roll(draft);
    case "skip":
      return skip(draft);
    case "step":
      return step(draft, action.to);
    case "end":
      rule(draft.phase.kind === "moving" && draft.phase.steps === 0, "Use all of your steps first.");
      return finishTurn(draft);
    case "defend": {
      rule(action.player === by, "Only the attacked survivor can answer.");
      return defend(draft, by, action.item);
    }
    case "push": {
      rule(draft.phase.kind === "push", "There is nobody to push.");
      rule(pushTargets(draft).includes(action.to), "The Viral cannot be pushed there.");
      const { steps, trail } = draft.phase;
      viral(draft).pos = action.to;
      // The Viral's turn ends when it is beaten back. A survivor keeps walking.
      draft.phase = { kind: "moving", steps: isViral(currentPlayer(draft)) ? 0 : steps, trail };
      draft.flags.cleanLanding = false;
      return settle(draft);
    }
    case "discard": {
      const player = currentPlayer(draft);
      rule(draft.phase.kind === "discard" && isSurvivor(player), "You do not need to discard.");
      takeItem(player, action.item);
      draft.discard.push(action.item);
      if (player.items.length <= HAND_LIMIT) passTurn(draft);
      return;
    }
  }
}

function readyViral(draft: GameState): Viral {
  const player = currentPlayer(draft);
  rule(isViral(player), "Only the Viral can do that.");
  rule(draft.phase.kind === "ready", "Do that before you roll.");
  return player;
}

function currentSurvivor(draft: GameState): Survivor {
  const player = currentPlayer(draft);
  rule(isSurvivor(player), "Only survivors can do that.");
  return player;
}

function takeItem(player: Survivor, item: ItemId) {
  const index = player.items.indexOf(item);
  rule(index >= 0, "You do not have that item.");
  player.items.splice(index, 1);
}

function drawItem(draft: GameState): ItemId | null {
  if (draft.deck.length === 0) {
    draft.deck = shuffle(draft, draft.discard);
    draft.discard = [];
  }
  return draft.deck.pop() ?? null;
}

function playItem(draft: GameState, item: ItemId, targetId?: PlayerId) {
  const player = currentSurvivor(draft);
  rule(canUse(draft, item), "You cannot use that now.");
  const targets = itemTargets(draft, item);
  const target = targets.find((other) => other.id === targetId);
  rule(targets.length === 0 || target, "Pick a player to use that on.");

  takeItem(player, item);
  draft.discard.push(item);
  log(draft, { type: "item", player: player.id, item, ...(target && { target: target.id }) });

  if (item === "adrenaline") draft.flags.adrenaline = true;
  if (item === "food") draft.flags.extraDice++;
  if (item === "trap") placeObstacle(draft, player.pos, "trap");
  if (item === "swapper" && target) [player.pos, target.pos] = [target.pos, player.pos];
  if (item === "summoner" && target) target.pos = player.pos;
}

function canInteract(draft: GameState) {
  return draft.phase.kind === "ready" || draft.phase.kind === "moving";
}

function give(draft: GameState, targetId: PlayerId, what: ItemId | "keycard") {
  const player = currentSurvivor(draft);
  rule(canInteract(draft), "You cannot trade now.");
  const target = companions(draft).find((other) => other.id === targetId);
  rule(target, "You must share a node to trade.");
  if (what === "keycard") {
    rule(player.keycards > 0, "You do not have a keycard.");
    player.keycards--;
    target.keycards++;
  } else {
    takeItem(player, what);
    target.items.push(what);
  }
  log(draft, { type: "give", player: player.id, target: target.id, what });
  settle(draft);
}

function cure(draft: GameState, targetId: PlayerId) {
  const player = currentSurvivor(draft);
  rule(canInteract(draft), "You cannot cure anyone now.");
  const target = cureTargets(draft).find((other) => other.id === targetId);
  rule(target, "You need a cure and an infected survivor on your node.");
  takeItem(player, "cure");
  draft.discard.push("cure");
  target.infected = false;
  target.immuneRound = draft.round;
  player.cures++;
  log(draft, { type: "item", player: player.id, item: "cure", target: target.id });
  restartTurn(draft);
}

/** The Viral's next dice are thrown early, so what the survivors hear is what will happen. */
function sniff(draft: GameState) {
  const player = currentSurvivor(draft);
  rule(draft.phase.kind === "ready" && canSniff(draft, player), "You cannot smell the Viral now.");
  player.lastSniff = draft.round;
  draft.scent = Array.from({ length: viralDice(viral(draft)) }, () => rollDie(draft));
  log(draft, { type: "sniff", player: player.id });
}

function roll(draft: GameState) {
  rule(draft.phase.kind === "ready", "You already rolled.");
  const player = currentPlayer(draft);
  // Protection can wear off while a survivor still shares the Viral's node. It bites instead of walking.
  const prey = biteable(draft);
  if (prey.length > 0) return attack(draft, prey, 0, [player.pos]);
  const foreseen = isViral(player) ? draft.scent : null;
  const dice = Array.from({ length: diceCount(draft) }, (_, i) => foreseen?.[i] ?? rollDie(draft));
  if (foreseen) draft.scent = null;
  let steps = dice.reduce((sum, die) => sum + die, 0);
  if (draft.flags.adrenaline) steps *= 2;
  if (draft.rain) steps = Math.max(1, Math.floor(steps / 2));
  if (isSurvivor(player)) player.cramped = false;
  log(draft, { type: "roll", player: player.id, dice, steps });
  draft.phase = { kind: "moving", steps, trail: [player.pos] };
  settle(draft);
}

const FORCED_STEPS = 5;
const MAX_RATS = 2;

function skip(draft: GameState) {
  rule(draft.phase.kind === "ready", "You already rolled.");
  rule(canSkip(draft), "You skipped last round. Roll this time.");
  const player = currentPlayer(draft);
  player.lastSkip = draft.round;
  const event = isViral(player) ? drawEvent(draft, VIRAL_EVENTS) : drawEvent(draft, SURVIVOR_EVENTS);
  log(draft, { type: "event", player: player.id, event });

  if (event === "panic" || event === "distraction") {
    draft.phase = { kind: "moving", steps: FORCED_STEPS, trail: [player.pos] };
    return settle(draft);
  }
  if (event === "rat" && isViral(player)) player.rats = Math.min(MAX_RATS, player.rats + 1);
  if (isSurvivor(player)) {
    if (event === "cramps") player.cramped = true;
    if (event === "lucky" && draft.discard.length > 0) {
      player.items.push(...draft.discard.splice(randomInt(draft, 0, draft.discard.length - 1), 1));
    }
  }
  finishTurn(draft);
}

function step(draft: GameState, to: NodeId) {
  rule(draft.phase.kind === "moving" && draft.phase.steps > 0, "You have no steps left.");
  const link = legalSteps(draft).find((option) => option.to === to);
  rule(link, "You cannot go there.");

  const player = currentPlayer(draft);
  const node = getNode(to);
  draft.flags.cleanLanding = playersAt(draft, to).length === 0 && !obstacleAt(draft, to);
  const { phase } = draft;
  player.pos = to;
  phase.trail.push(to);
  phase.steps = link.cost === "drain" || node.kind === "house" ? 0 : phase.steps - 1;

  if (isSurvivor(player)) {
    if (isExit(to)) {
      draft.gateOpen = true;
      player.escaped = true;
      phase.steps = 0;
      log(draft, { type: "escape", player: player.id });
      return settle(draft);
    }
    if (node.house) searchHouse(draft, player, node.house);
  }

  hitObstacle(draft, to);

  const here = playersAt(draft, to);
  const targets = here.filter(isSurvivor).filter((survivor) => canBite(draft, survivor));
  if (targets.length > 0 && here.some(isViral) && (isViral(player) || targets.includes(player as Survivor))) {
    return attack(draft, targets, phase.steps, phase.trail);
  }
  settle(draft);
}

function hitObstacle(draft: GameState, node: NodeId) {
  const obstacle = obstacleAt(draft, node);
  if (!obstacle || draft.phase.kind !== "moving") return;
  const player = currentPlayer(draft);
  const ignored = isViral(player) ? "vomit" : "trap";
  if (obstacle.kind === ignored) return;

  removeObstacle(draft, node);
  let tanked = isSurvivor(player) && player.infected;
  if (isViral(player) && player.skills.includes("tank") && !draft.flags.tanked) {
    draft.flags.tanked = true;
    tanked = true;
  }
  log(draft, { type: "blocked", player: player.id, obstacle: obstacle.kind, tanked });
  if (tanked) return;
  draft.phase.steps = 0;
  if (isSurvivor(player) && obstacle.kind === "vomit") infect(draft, player, "vomit");
}

function searchHouse(draft: GameState, player: Survivor, house: number) {
  player.visited.push(house);
  let found: Find = "nothing";
  if (player.keycardHouse === house) {
    player.keycards++;
    found = "keycard";
  } else if (draft.houses[house - 1]! > 0) {
    const item = drawItem(draft);
    if (item) {
      draft.houses[house - 1]!--;
      if (player.infected && item === "cure") {
        // Nobody would carry this one to a friend first.
        draft.discard.push(item);
        player.infected = false;
        player.immuneRound = draft.round;
        found = "cure";
      } else {
        player.items.push(item);
        found = "item";
      }
    }
  }
  log(draft, { type: "house", player: player.id, house, found });
}

function defend(draft: GameState, by: PlayerId, item: ItemId | null) {
  rule(draft.phase.kind === "defend", "Nobody is attacking.");
  const { phase } = draft;
  const survivor = getPlayer(draft, by) as Survivor;
  phase.waiting = phase.waiting.filter((id) => id !== by);

  if (item) {
    rule(isWeapon(item), "That is not a weapon.");
    takeItem(survivor, item);
    draft.discard.push(item);
    const tanked = viral(draft).skills.includes("tank") && !draft.flags.tanked;
    log(draft, { type: "block", player: by, item, tanked });
    if (!tanked) {
      // One weapon covers everyone on the node.
      for (const id of phase.targets) (getPlayer(draft, id) as Survivor).shielded = true;
      draft.phase = { kind: "push", by, distance: PUSH[item], steps: phase.steps, trail: phase.trail };
      return;
    }
    draft.flags.tanked = true;
    if (survivor.items.some(isWeapon)) phase.waiting.push(by);
  }
  if (phase.waiting.length === 0) resolveBite(draft);
}
