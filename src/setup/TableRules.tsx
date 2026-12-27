import type { BotLevel, HouseRules } from "../engine";
import { MAPS } from "../board/board";
import { SIGHT } from "../engine";
import type { TimeLimit } from "../session/protocol";
import { TIME_LIMITS } from "../session/protocol";
import { Check } from "../ui/Check";
import { Icon } from "../ui/Icon";
import { Segmented } from "../ui/Segmented";

/** What a table can switch. The map is a rule of its own kind. */
type Switch = Exclude<keyof HouseRules, "map">;
export const HOUSE_RULES: Record<Switch, string> = {
  indoors: "The Summoner works from inside a house",
  scavenger: "The infected search houses and sniff out the Viral",
  dark: `Darkness: you see the Viral only within ${SIGHT} steps`,
  known: "Everybody knows where the keycards are",
  calm: "Nothing happens on purple nodes",
  scarce: "Houses hold fewer cards",
  fierce: "The Viral mutates twice as fast",
};
const RULES = Object.entries(HOUSE_RULES) as [Switch, string][];
/** Rules that are on until somebody turns them off, and what is true without them. */
const WITHOUT: Partial<Record<Switch, string>> = {
  indoors: "The Summoner does not work from inside a house",
  scavenger: "The infected cannot enter houses or sniff",
};
const isOn = (rules: HouseRules, rule: Switch) => rules[rule] ?? rule in WITHOUT;

/** What this table plays differently from any other, in words. */
export const rulesInForce = (rules: HouseRules) => [
  ...(rules.map && rules.map !== "village" ? [`Map: ${MAPS[rules.map].name}`] : []),
  ...RULES.flatMap(([rule, label]) => {
    const without = WITHOUT[rule];
    return without ? (rules[rule] === false ? [without] : []) : rules[rule] ? [label] : [];
  }),
];

export function HouseRulesForm({ rules, onChange }: { rules: HouseRules; onChange: (rules: HouseRules) => void }) {
  return (
    <details className="group" open={RULES.some(([rule]) => rules[rule] !== undefined)}>
      <summary className="text-bone/75 hover:text-bone flex min-h-11 cursor-pointer list-none items-center gap-2 text-lg font-semibold [&::-webkit-details-marker]:hidden">
        <Icon name="back" className="size-5 rotate-180 transition-transform group-open:-rotate-90" />
        House rules
      </summary>
      {RULES.map(([rule, label]) => (
        <Check
          key={rule}
          label={label}
          value={isOn(rules, rule)}
          onChange={(on) => onChange({ ...rules, [rule]: on })}
        />
      ))}
    </details>
  );
}

export const TimeLimits = ({ limit, onChange }: { limit: TimeLimit; onChange: (limit: TimeLimit) => void }) => (
  <Segmented
    label="Time for a move"
    titled
    value={`${limit}`}
    options={TIME_LIMITS.map((seconds) => ({
      value: `${seconds}`,
      label: seconds ? `${seconds / 60} min` : "No clock",
    }))}
    onChange={(value) => onChange(Number(value) as TimeLimit)}
  />
);

export const BotLevels = ({ level, onChange }: { level: BotLevel; onChange: (level: BotLevel) => void }) => (
  <Segmented
    label="How the bots play"
    titled
    value={level}
    options={[
      { value: "relaxed", label: "Relaxed" },
      { value: "sharp", label: "Sharp" },
      { value: "ruthless", label: "Ruthless" },
    ]}
    onChange={onChange}
  />
);
