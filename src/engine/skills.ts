export type SkillId = "mindsEye" | "tank" | "onslaught" | "pathfinder" | "acidReflux" | "agility" | "apex";

export interface SkillInfo {
  id: SkillId;
  name: string;
  effect: string;
  requires: readonly SkillId[];
}

export const SKILL_COST = 3;
export const POINTS_PER_TURN = 1;
export const POINTS_PER_INFECTION = 2;

/** The rules, the bots, the skill tree and the companion all read this table. */
export const SKILLS: Record<SkillId, SkillInfo> = {
  mindsEye: {
    id: "mindsEye",
    name: "Mind's Eye",
    effect: "Before rolling, look at the hand of any one survivor.",
    requires: [],
  },
  tank: {
    id: "tank",
    name: "Tank",
    effect: "Shrug off one weapon, trap or obstacle on every player's turn.",
    requires: ["mindsEye"],
  },
  onslaught: {
    id: "onslaught",
    name: "Onslaught",
    effect: "Attack someone, even if they block it, and take another turn. Once per round.",
    requires: ["tank"],
  },
  pathfinder: {
    id: "pathfinder",
    name: "Pathfinder",
    effect: "Use every shortcut, and climb cliffs from below.",
    requires: [],
  },
  acidReflux: {
    id: "acidReflux",
    name: "Acid Reflux",
    effect: "Before rolling, spit vomit on a neighbouring node. It infects whoever steps in it.",
    requires: ["pathfinder"],
  },
  agility: {
    id: "agility",
    name: "Agility",
    effect: "Roll one extra die every turn.",
    requires: ["acidReflux"],
  },
  apex: {
    id: "apex",
    name: "Apex",
    effect: "Enter houses. Your bite now kills, even survivors who are already infected.",
    requires: ["onslaught", "agility"],
  },
};

export const SKILL_IDS = Object.keys(SKILLS) as SkillId[];

export function canLearn(skill: SkillId, owned: readonly SkillId[], points: number): boolean {
  return !owned.includes(skill) && points >= SKILL_COST && SKILLS[skill].requires.every((id) => owned.includes(id));
}
