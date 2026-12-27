import type { NodeId } from "../board/board";
import { getNode, houseNode, isExit } from "../board/board";
import type { Travel } from "../board/distance";
import { distancesTo } from "../board/distance";
import type { ItemId } from "./items";
import {
  canBite,
  canUse,
  companions,
  cureTargets,
  getPlayer,
  isActive,
  isSurvivor,
  legalSteps,
  mapOf,
  obstacleAt,
  pushTargets,
  spitTargets,
  stepsFrom,
  survivors,
  viral,
  viralDice,
  weaponsOf,
} from "./queries";
import { inTheDark } from "./darkness";
import { chanceToRoll } from "./odds";
import type { SkillId } from "./skills";
import { canLearn } from "./skills";
import { viralTravel } from "./threat";
import type { Action, GameState, Player, PlayerId, Survivor, Viral } from "./types";

const SURVIVOR_TRAVEL: Travel = { shortcuts: true, climbs: false, houses: true };

const FAR = 99;
const distance = (from: NodeId, goal: NodeId, travel: Travel) => distancesTo(goal, travel).get(from) ?? FAR;

export const BOT_LEVELS = ["relaxed", "sharp", "ruthless"] as const;
export type BotLevel = (typeof BOT_LEVELS)[number];

/** Picks a move using only what this player could see at a real table. Relaxed bots wander off now and then. Ruthless ones weigh the odds. */
export function chooseAction(state: GameState, id: PlayerId, level: BotLevel = "sharp"): Action {
  return choose(inTheDark(state, id), id, level);
}

function choose(state: GameState, id: PlayerId, level: BotLevel): Action {
  const me = getPlayer(state, id);
  const { phase } = state;
  if (phase.kind === "defend") return { type: "defend", player: id, item: weaponsOf(me as Survivor)[0] ?? null };
  if (phase.kind === "push") return { type: "push", to: furthestPush(state) };
  if (phase.kind === "discard") return { type: "discard", item: worstItem(me as Survivor) };
  if (phase.kind === "moving") return move(state, me, level);
  return isSurvivor(me) ? prepareSurvivor(state, me) : prepareViral(state, me);
}

function furthestPush(state: GameState): NodeId {
  const travel = viralTravel(viral(state));
  const safety = (node: NodeId) => nearestPrey(state, node, travel);
  return pushTargets(state).reduce((best, node) => (safety(node) > safety(best) ? node : best));
}

const KEEP_ORDER: ItemId[] = ["trap", "swapper", "summoner", "food", "adrenaline", "pan", "bat", "cure"];
const worstItem = (me: Survivor) => KEEP_ORDER.find((item) => me.items.includes(item))!;

function nearestPrey(state: GameState, from: NodeId, travel: Travel): number {
  const prey = survivors(state).filter((s) => canBite(state, s));
  return Math.min(FAR, ...prey.map((s) => distance(from, s.pos, travel)));
}

/* ---------- Before rolling ---------- */

function prepareSurvivor(state: GameState, me: Survivor): Action {
  const patient = cureTargets(state)[0];
  if (patient) return { type: "cure", target: patient.id };

  const threat = distance(viral(state).pos, me.pos, viralTravel(viral(state)));
  const goal = distance(me.pos, survivorGoal(state, me), SURVIVOR_TRAVEL);
  const sick = survivors(state).find((s) => s.id !== me.id && s.infected && isActive(s));

  if (sick && me.items.includes("cure") && canUse(state, "summoner")) {
    return { type: "use", item: "summoner", target: sick.id };
  }
  if (threat <= 6 && canUse(state, "trap")) return { type: "use", item: "trap" };
  if ((threat <= 7 || goal > 8) && canUse(state, "adrenaline")) return { type: "use", item: "adrenaline" };
  if ((threat <= 9 || goal > 10) && canUse(state, "food")) return { type: "use", item: "food" };
  return { type: "roll" };
}

const SKILL_PLAN: SkillId[] = ["pathfinder", "acidReflux", "agility", "mindsEye", "tank", "onslaught", "apex"];

function prepareViral(state: GameState, me: Viral): Action {
  const skill = SKILL_PLAN.find((id) => canLearn(id, me.skills, me.points));
  if (skill) return { type: "learn", skill };
  if (me.rats > 0) return { type: "eat-rat" };

  if (me.skills.includes("acidReflux") && !state.flags.spat) {
    const travel = viralTravel(me);
    const spots = spitTargets(state);
    const close = (node: NodeId) => nearestPrey(state, node, travel);
    if (spots.length > 0) {
      return { type: "spit", node: spots.reduce((best, node) => (close(node) < close(best) ? node : best)) };
    }
  }
  return { type: "roll" };
}

/* ---------- Moving ---------- */

function survivorGoal(state: GameState, me: Survivor): NodeId {
  const others = survivors(state).filter((s) => s.id !== me.id && isActive(s));
  const nearest = (nodes: NodeId[]) =>
    nodes.reduce<NodeId | null>((best, node) => {
      if (!best) return node;
      return distance(me.pos, node, SURVIVOR_TRAVEL) < distance(me.pos, best, SURVIVOR_TRAVEL) ? node : best;
    }, null);

  const home = (house: number) => houseNode(mapOf(state).id, house).id;
  if (me.infected) return nearest(others.filter((s) => !s.infected).map((s) => s.pos)) ?? me.pos;
  if (me.keycards > 0 || state.gateOpen) return mapOf(state).exit;
  if (me.items.includes("cure")) {
    const sick = nearest(others.filter((s) => s.infected).map((s) => s.pos));
    if (sick && distance(me.pos, sick, SURVIVOR_TRAVEL) <= 12) return sick;
  }
  // The announcement is public, so bots remember it too.
  if (state.announced && !me.visited.includes(me.keycardHouse)) return home(me.keycardHouse);
  const unvisited = state.houses.flatMap((_, i) => (me.visited.includes(i + 1) ? [] : [home(i + 1)]));
  return nearest(unvisited) ?? mapOf(state).exit;
}

/** Scores standing on `node`. Higher is better. */
type Judge = (node: NodeId, isFinal: boolean) => number;

function judgeSurvivor(state: GameState, me: Survivor, ruthless: boolean): Judge {
  const goal = survivorGoal(state, me);
  const hunter = viral(state);
  const travel = viralTravel(hunter);
  return (node, isFinal) => {
    if (isExit(node)) return 1000;
    if (me.infected) return isFinal ? -distance(node, goal, SURVIVOR_TRAVEL) : 0;
    let score = 0;
    if (node === hunter.pos && canBite(state, me)) score -= weaponsOf(me).length > 0 ? 30 : 400;
    if (obstacleAt(state, node)?.kind === "vomit") score -= 400;
    if (!isFinal) return score;
    const threat = distance(hunter.pos, node, travel);
    const indoors = getNode(node).kind === "house" && !travel.houses;
    if (ruthless && !indoors) score -= chanceToRoll(threat, viralDice(hunter)) * (weaponsOf(me).length > 0 ? 6 : 22);
    else if (threat < 8 && !indoors) score -= (8 - threat) * 1.5;
    return score - distance(node, goal, SURVIVOR_TRAVEL) + (node === goal ? 5 : 0);
  };
}

function judgeViral(state: GameState, me: Viral, ruthless: boolean): Judge {
  const travel = viralTravel(me);
  const prey = survivors(state).filter((s) => canBite(state, s));
  return (node, isFinal) => {
    let score = prey.filter((s) => s.pos === node).length * 200;
    if (obstacleAt(state, node) && obstacleAt(state, node)?.kind !== "vomit") score -= 20;
    if (!isFinal) return score;
    if (!ruthless) return score - nearestPrey(state, node, travel);
    // Hunts whoever is closest to getting out, not just whoever is closest.
    const pull = prey.map((s) => {
      const leaving =
        s.keycards > 0 || state.gateOpen ? 14 - Math.min(14, distance(s.pos, mapOf(state).exit, SURVIVOR_TRAVEL)) : 0;
      return distance(node, s.pos, travel) - leaving * 0.6;
    });
    return score - Math.min(FAR, ...pull);
  };
}

const SEARCH_LIMIT = 4000;

/** Moments when even a careless player pays attention. */
const inDanger = (state: GameState, me: Player) =>
  isSurvivor(me) && distance(viral(state).pos, me.pos, viralTravel(viral(state))) <= 3;

/** Walks every route the roll allows and takes the first step of the best one. */
function move(state: GameState, me: Player, level: BotLevel): Action {
  if (state.phase.kind !== "moving") return { type: "end" };
  if (isSurvivor(me)) {
    const patient = cureTargets(state)[0];
    if (patient) return { type: "cure", target: patient.id };
    // An infected survivor hands cures to someone who can still use them.
    const helper = me.infected && me.items.includes("cure") && companions(state).find((s) => !s.infected);
    if (helper) return { type: "give", target: helper.id, what: "cure" };
  }

  const options = legalSteps(state);
  if (options.length === 0) return { type: "end" };
  if (level === "relaxed" && !inDanger(state, me)) {
    // Taken from the dice seed instead of a new roll, so a replayed game makes the same mistakes.
    const whim = (state.rng ^ (state.phase.steps * 0x9e3779b1)) >>> 0;
    if (whim % 100 < 45) return { type: "step", to: options[whim % options.length]!.to };
  }

  const ruthless = level === "ruthless";
  const judge = isSurvivor(me) ? judgeSurvivor(state, me, ruthless) : judgeViral(state, me, ruthless);
  let budget = SEARCH_LIMIT;
  const best = (node: NodeId, steps: number, trail: NodeId[]): number => {
    budget--;
    const next = steps > 0 && budget > 0 ? stepsFrom(state, me, node, trail) : [];
    if (next.length === 0) return judge(node, true);
    const onward = next.map((link) => {
      const left = link.cost === "drain" || getNode(link.to).kind === "house" ? 0 : steps - 1;
      return best(link.to, left, [...trail, link.to]);
    });
    return judge(node, false) + Math.max(...onward);
  };

  const { steps, trail } = state.phase;
  const scored = options.map((link) => {
    const left = link.cost === "drain" || getNode(link.to).kind === "house" ? 0 : steps - 1;
    budget = SEARCH_LIMIT;
    return { to: link.to, score: best(link.to, left, [...trail, link.to]) };
  });
  return { type: "step", to: scored.reduce((a, b) => (b.score > a.score ? b : a)).to };
}
