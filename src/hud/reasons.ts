import type { NodeId } from "../board/board";
import { getNode, isExit, linksFrom } from "../board/board";
import { distancesTo } from "../board/distance";
import type { GameView, ItemId, Player, SkillId, Survivor, Viral } from "../engine";
import { inHouse, isSurvivor, isWeapon, itemTargets, mayEnter, obstacleAt, SKILL_COST, SKILLS } from "../engine";

/* Why the rules say no, in words for the player who just tried. */

export const SKIPPED = "You stayed put a short while ago. You can only do that every other round.";

/** Why an infected survivor smells nothing new. */
export const whyNotSniff = ({ scent }: Pick<GameView, "scent">) =>
  scent
    ? "Everybody already knows how far the Viral goes next."
    : "Your nose needs a rest. You can sniff every other round.";

/** Why this card does nothing right now. */
export function whyNotCard(view: GameView, me: Survivor, item: ItemId): string {
  if (view.phase.kind === "defend") return "Only a Frying Pan or a Baseball Bat stops a bite.";
  if (item === "cure") {
    return me.infected
      ? "You cannot cure yourself. Stand with a healthy survivor and give them this card."
      : "Nobody infected is on your node. Go to them, or bring them here with a Summoner.";
  }
  if (me.infected) return "The infected cannot use cards. You can still give them to somebody on your node.";
  if (isWeapon(item)) return "Keep it for later. When the Viral attacks, you are asked whether to use it.";
  if (view.phase.kind !== "ready") return "You already rolled. This card only works before the roll.";
  if (item === "adrenaline") return "You already took Adrenaline this turn.";
  if (inHouse(me) && (item !== "summoner" || view.rules.indoors === false)) {
    return "This does not work inside a house. Use it on a turn that starts outside.";
  }
  if (item === "trap" && obstacleAt(view, me.pos)) return "Something already lies on this node.";
  if (item === "swapper" && itemTargets(view, item).length === 0) return "Everybody else is inside a house.";
  if (item === "summoner" && itemTargets(view, item).length === 0) return "No other survivor is left on the board.";
  return "This card does not work right now.";
}

/** Why the Viral cannot learn this skill yet. */
export function whyNotSkill(viral: Viral, skill: SkillId, ready: boolean): string {
  if (!ready) return "You can only learn at the start of your turn, before you roll.";
  const missing = SKILLS[skill].requires.filter((id) => !viral.skills.includes(id));
  if (missing.length > 0) return `Learn ${missing.map((id) => SKILLS[id].name).join(" and ")} first.`;
  return `This costs ${SKILL_COST} points and you have ${viral.points}. You gain one each turn, and more for a bite.`;
}

/** Why a player whose turn it is cannot pick this node. Null for the one they stand on. */
export function whyNotNode(view: GameView, me: Player, node: NodeId, spitting: boolean): string | null {
  const { phase } = view;
  if (phase.kind === "push") return "The Viral cannot land there. Pick a marked node.";
  if (node === me.pos) return null;
  if (phase.kind === "ready") {
    return spitting ? "Acid only reaches an empty node right next to you." : "Roll the dice first. Then pick a node.";
  }
  if (phase.kind !== "moving") return null;
  if (phase.steps === 0) return "You have no steps left.";
  return whyNoWay(view, me, node, phase);
}

function whyNoWay(view: GameView, me: Player, node: NodeId, { steps, trail }: { steps: number; trail: NodeId[] }) {
  if (trail.includes(node)) return "You already walked there. You cannot step on the same node twice in a turn.";
  const { house } = getNode(node);
  if (isSurvivor(me)) {
    if (isExit(node) && me.infected) return "The infected cannot leave. Find somebody with a cure first.";
    if (isExit(node) && !view.gateOpen && me.keycards === 0) return "The gate is locked. Find your keycard first.";
    if (house && !mayEnter(view, me)) return "The infected cannot go into houses.";
    if (house && me.visited.includes(house)) return `You already searched house ${house}.`;
  } else {
    if (isExit(node)) return "The Viral cannot leave.";
    if (house && !me.skills.includes("apex")) return "The Viral needs Apex to go into houses.";
  }
  const link = linksFrom(me.pos).find(({ to }) => to === node);
  if (link && !isSurvivor(me) && !me.skills.includes("pathfinder")) return "The Viral needs Pathfinder for shortcuts.";
  if (link?.reverse) return "That way is one-way. It only leads to where you stand.";
  const climbs = !isSurvivor(me) && me.skills.includes("pathfinder");
  const away = distancesTo(node, { shortcuts: isSurvivor(me) || climbs, climbs, houses: true }).get(me.pos);
  if (away === undefined || away > steps) {
    return `Too far. You have ${steps} ${steps === 1 ? "step" : "steps"} left.`;
  }
  return "You cannot get there this turn. Something is in the way, or a shortcut would use up your steps.";
}
