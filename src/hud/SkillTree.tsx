import type { SkillId, Viral } from "../engine";
import { canLearn, SKILL_COST, SKILLS } from "../engine";
import { Button } from "../ui/Button";
import { Dialog } from "../ui/Dialog";
import { WhyNot } from "../ui/WhyNot";
import { whyNotSkill } from "./reasons";

const BRANCHES: SkillId[][] = [
  ["pathfinder", "acidReflux", "agility"],
  ["mindsEye", "tank", "onslaught"],
];

interface SkillTreeProps {
  viral: Viral;
  canSpend: boolean;
  onLearn: (skill: SkillId) => void;
  onClose: () => void;
}

export function SkillTree({ viral, canSpend, onLearn, onClose }: SkillTreeProps) {
  const card = (id: SkillId) => {
    const skill = SKILLS[id];
    const owned = viral.skills.includes(id);
    const open = canSpend && canLearn(id, viral.skills, viral.points);
    return (
      <li
        key={id}
        className={`flex gap-3 rounded-md border-2 p-3 ${owned ? "border-virus bg-moss" : "bg-slate border-black"}`}
      >
        <img src={`/skills/${id}.webp`} alt="" className={`size-14 rounded-full ${owned || open ? "" : "grayscale"}`} />
        <div className="grow">
          <h3 className="text-xl font-bold">{skill.name}</h3>
          <p className="text-bone/80 text-base leading-tight">{skill.effect}</p>
          {owned ? (
            <p className="text-virus mt-1 font-semibold">Learned</p>
          ) : open ? (
            <Button className="mt-2 min-h-10 text-lg" variant="primary" onClick={() => onLearn(id)}>
              Learn for {SKILL_COST}
            </Button>
          ) : (
            <WhyNot why={whyNotSkill(viral, id, canSpend)} className="mt-2 min-h-10 text-lg">
              Learn for {SKILL_COST}
            </WhyNot>
          )}
        </div>
      </li>
    );
  };

  return (
    <Dialog title={`Mutations: ${viral.points} points`} onClose={onClose} wide>
      <p className="text-bone/80 mb-4">
        You gain 1 point each turn and 2 for every new infection. Each skill needs the one above it.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        {BRANCHES.map((branch) => (
          <ul key={branch[0]} className="grid content-start gap-3">
            {branch.map(card)}
          </ul>
        ))}
      </div>
      <ul className="mt-3">{card("apex")}</ul>
    </Dialog>
  );
}
