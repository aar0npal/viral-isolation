import type { NodeId } from "../board/board";
import { getNode, houseNode, isExit } from "../board/board";
import type { Travel } from "../board/distance";
import { distancesTo } from "../board/distance";
import type { ItemId } from "./items";
import { HAND_LIMIT } from "./items";
import {
  canBite,
  canSniff,
  canUse,
  companions,
  cureTargets,
  getPlayer,
  isActive,
  isSurvivor,
  itemTargets,
  legalSteps,
  mapOf,
  obstacleAt,
  pushTargets,
  spitTargets,
  stepsFrom,
  survivors,
  viral,
  weaponsOf,
} from "./queries";
import { inTheDark } from "./darkness";
import { chanceOfSteps } from "./odds";
import type { SkillId } from "./skills";
import { canLearn } from "./skills";
import { viralTravel } from "./threat";
import type { Action, GameState, Player, PlayerId, Survivor, Viral } from "./types";

const SURVIVOR_TRAVEL: Travel = { shortcuts: true, climbs: false, houses: true };

const FAR = 99;
const distance = (from: NodeId, goal: NodeId, travel: Travel) => distancesTo(goal, travel).get(from) ?? FAR;

export const BOT_LEVELS = ["relaxed", "sharp", "ruthless"] as const;
export type BotLevel = (typeof BOT_LEVELS)[number];

/** Picks a move using only what this player could see at a real table. Relaxed bots wander off now and then. Ruthless ones weigh the odds. None of them leaves a friend behind lightly. */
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

const KEEP_ORDER: ItemId[] = ["trap", "food", "swapper", "adrenaline", "summoner", "pan", "bat", "cure"];
const worstItem = (me: Survivor) => KEEP_ORDER.find((item) => me.items.includes(item))!;

function nearestPrey(state: GameState, from: NodeId, travel: Travel): number {
  const prey = survivors(state).filter((s) => canBite(state, s));
  return Math.min(FAR, ...prey.map((s) => distance(from, s.pos, travel)));
}

/* ---------- Helping friends ---------- */

const nearestTo = (from: NodeId, nodes: readonly NodeId[]): NodeId | null =>
  nodes.reduce<NodeId | null>((best, node) => {
    if (!best) return node;
    return distance(from, node, SURVIVOR_TRAVEL) < distance(from, best, SURVIVOR_TRAVEL) ? node : best;
  }, null);

const closestTo = (me: Survivor, others: readonly Survivor[]): Survivor | null => {
  const spots = others.map((s) => s.pos);
  return others.find((s) => s.pos === nearestTo(me.pos, spots)) ?? null;
};

/** The infected friend to help first: people before bots, then whoever is closest. */
function patientOf(state: GameState, me: Survivor): Survivor | null {
  if (me.infected) return null;
  const sick = survivors(state).filter((s) => s.id !== me.id && s.infected && isActive(s));
  const people = sick.filter((s) => !s.bot);
  return closestTo(me, people.length > 0 ? people : sick);
}

const cureChoice = (state: GameState) => {
  const here = cureTargets(state);
  return here.find((s) => !s.bot) ?? here[0];
};

/** Houses this survivor has not searched. */
const unsearched = (state: GameState, me: Survivor) =>
  state.houses.flatMap((_, i) => (me.visited.includes(i + 1) ? [] : [houseNode(mapOf(state).id, i + 1).id]));

/** Where to go for an infected friend: to them with a cure, or to the next house to look for one. */
function rescueGoal(state: GameState, me: Survivor): NodeId | null {
  const patient = patientOf(state, me);
  if (!patient) return null;
  if (me.items.includes("cure")) return patient.pos;
  // One keycard frees everybody. While somebody else can look for a cure, whoever holds it opens the gate.
  if (me.keycards > 0 && !state.gateOpen && healthyFriends(state, me).length > 0) return null;
  // A bot would understand. A person would have to watch everybody leave.
  return patient.bot ? null : nearestTo(me.pos, unsearched(state, me));
}

/* ---------- Infected ---------- */

/** Cards worth a detour to a friend. */
const WORTH_A_VISIT = 2;

/** Something an infected survivor can put in the hands of a friend on the same node. */
function handOver(state: GameState, me: Survivor): Action | null {
  if (!me.infected) return null;
  const friends = companions(state).filter((s) => !s.infected);
  const target = friends[0];
  if (!target) return null;
  if (me.items.includes("cure")) return { type: "give", target: target.id, what: "cure" };
  if (me.keycards > 0 && !state.gateOpen) return { type: "give", target: target.id, what: "keycard" };
  const roomy = friends.find((s) => s.items.length < HAND_LIMIT);
  const card = me.items.toSorted((a, b) => KEEP_ORDER.indexOf(b) - KEEP_ORDER.indexOf(a))[0];
  return state.rules.scavenger && roomy && card ? { type: "give", target: roomy.id, what: card } : null;
}

/** To a friend with whatever helps them, or else to the next house. */
function infectedGoal(state: GameState, me: Survivor): NodeId {
  const friend = closestTo(me, healthyFriends(state, me))?.pos ?? me.pos;
  if (!state.rules.scavenger) return friend;
  const loaded = me.items.includes("cure") || (me.keycards > 0 && !state.gateOpen) || me.items.length >= WORTH_A_VISIT;
  if (loaded) return friend;
  if (state.announced && !state.gateOpen && !me.visited.includes(me.keycardHouse)) {
    return houseNode(mapOf(state).id, me.keycardHouse).id;
  }
  // A house on the way is worth a look, but a friend may bring a cure.
  return (
    nearestTo(
      me.pos,
      [friend, ...unsearched(state, me)].filter((node) => node !== me.pos),
    ) ?? friend
  );
}

/* ---------- The way out ---------- */

/** Steps to the exit within reach of one roll, more or less. */
const NEAR_EXIT = 7;
/** A card is worth playing when it saves at least a whole roll. */
const WORTH_A_CARD = 7;

const healthyFriends = (state: GameState, me: Survivor) =>
  survivors(state).filter((s) => s.id !== me.id && isActive(s) && !s.infected);

const toExit = (state: GameState, { pos }: Player) => distance(pos, mapOf(state).exit, SURVIVOR_TRAVEL);

/** People first, then whoever has the longest way. */
const mostLost = (state: GameState, others: readonly Survivor[]) =>
  others.toSorted((a, b) => Number(a.bot) - Number(b.bot) || toExit(state, b) - toExit(state, a))[0];

/** Moves the keycard towards the gate, or friends after it, with a Summoner or a Swapper. */
function shortenTheWay(state: GameState, me: Survivor): Action | null {
  const mine = toExit(state, me);
  const saved = (other: Player) => toExit(state, other) - mine;
  const holders = healthyFriends(state, me).filter((s) => s.keycards > 0);
  const open = state.gateOpen || me.keycards > 0;

  if (canUse(state, "summoner") && mine <= NEAR_EXIT) {
    // Whoever holds the keycard comes here, or else everybody who is still far from an open gate.
    const wanted = open ? healthyFriends(state, me) : holders;
    const guests = wanted.filter((s) => itemTargets(state, "summoner").includes(s) && saved(s) >= WORTH_A_CARD);
    const guest = mostLost(state, guests);
    if (guest) return { type: "use", item: "summoner", target: guest.id };
  }
  if (canUse(state, "swapper")) {
    const spots = itemTargets(state, "swapper");
    if (open) {
      // Once the gate stands open, only the Viral deserves the longer way.
      const near = spots.filter((other) => -saved(other) >= WORTH_A_CARD && (!state.gateOpen || !isSurvivor(other)));
      const best = near.toSorted((a, b) => toExit(state, a) - toExit(state, b))[0];
      if (best) return { type: "use", item: "swapper", target: best.id };
    } else if (mine <= NEAR_EXIT) {
      const holder = holders.find((s) => spots.includes(s) && saved(s) >= WORTH_A_CARD);
      if (holder) return { type: "use", item: "swapper", target: holder.id };
    }
  }
  return null;
}

/* ---------- Before rolling ---------- */

function prepareSurvivor(state: GameState, me: Survivor): Action {
  if (canSniff(state, me)) return { type: "sniff" };
  const here = cureChoice(state);
  if (here) return { type: "cure", target: here.id };
  const patient = patientOf(state, me);

  const threat = distance(viral(state).pos, me.pos, viralTravel(viral(state)));
  const goal = distance(me.pos, survivorGoal(state, me), SURVIVOR_TRAVEL);

  if (patient && me.items.includes("cure") && canUse(state, "summoner")) {
    return { type: "use", item: "summoner", target: patient.id };
  }
  // Nobody runs for the gate past a friend they can save.
  const shortcut = rescueGoal(state, me) ? null : shortenTheWay(state, me);
  if (shortcut) return shortcut;
  if (threat <= 6 && canUse(state, "trap")) return { type: "use", item: "trap" };
  // With a cure or a keycard in hand, every step counts for more than one person.
  const urgent = goal > 6 && (me.keycards > 0 || (patient !== null && me.items.includes("cure")));
  if ((threat <= 7 || goal > 8 || urgent) && canUse(state, "adrenaline")) return { type: "use", item: "adrenaline" };
  if ((threat <= 9 || goal > 10 || urgent) && canUse(state, "food")) return { type: "use", item: "food" };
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
  if (me.infected) return infectedGoal(state, me);
  const rescue = rescueGoal(state, me);
  if (rescue && (me.items.includes("cure") || me.keycards > 0 || state.gateOpen)) return rescue;
  if (me.keycards > 0 || state.gateOpen) return mapOf(state).exit;
  // The announcement is public, so bots remember it too.
  if (state.announced && !me.visited.includes(me.keycardHouse)) {
    return houseNode(mapOf(state).id, me.keycardHouse).id;
  }
  return nearestTo(me.pos, unsearched(state, me)) ?? mapOf(state).exit;
}

/** The place a survivor should head for, going by what they know. */
export const goalOf = (state: GameState, me: Survivor) => survivorGoal(inTheDark(state, me.id), me);

/** Scores standing on `node`. Higher is better. */
type Judge = (node: NodeId, isFinal: boolean) => number;

function judgeSurvivor(state: GameState, me: Survivor, ruthless: boolean): Judge {
  const goal = survivorGoal(state, me);
  const patient = me.items.includes("cure") ? patientOf(state, me) : null;
  const staying = rescueGoal(state, me) !== null;
  const hunter = viral(state);
  const travel = viralTravel(hunter);
  return (node, isFinal) => {
    if (isExit(node)) return staying ? -200 : 1000;
    if (me.infected) return isFinal ? -distance(node, goal, SURVIVOR_TRAVEL) : 0;
    // Curing takes no steps, so walking past them is enough.
    let score = node === patient?.pos ? 150 : 0;
    if (node === hunter.pos && canBite(state, me)) score -= weaponsOf(me).length > 0 ? 30 : 400;
    if (obstacleAt(state, node)?.kind === "vomit") score -= 400;
    if (!isFinal) return score;
    const threat = distance(hunter.pos, node, travel);
    const indoors = getNode(node).kind === "house" && !travel.houses;
    // Everybody listens once somebody has sniffed out the next roll.
    if ((ruthless || state.scent) && !indoors) {
      score -= chanceOfSteps(state, threat) * (weaponsOf(me).length > 0 ? 6 : 22);
    } else if (threat < 8 && !indoors) score -= (8 - threat) * 1.5;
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
    const patient = cureChoice(state);
    if (patient) return { type: "cure", target: patient.id };
    const gift = handOver(state, me);
    if (gift) return gift;
  }

  const options = legalSteps(state);
  if (options.length === 0) return { type: "end" };
  const devoted = isSurvivor(me) && (rescueGoal(state, me) !== null || (me.keycards > 0 && !state.gateOpen));
  if (level === "relaxed" && !devoted && !inDanger(state, me)) {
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
