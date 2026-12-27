import type { LogEntry } from "../engine";
import type { IconName } from "../ui/Icon";
import { Icon } from "../ui/Icon";

const LOOKS: Record<LogEntry["type"], { icon: IconName; color: string }> = {
  round: { icon: "moon", color: "bg-slate text-bone" },
  turn: { icon: "person", color: "bg-slate text-bone" },
  roll: { icon: "die", color: "bg-bone text-ink" },
  event: { icon: "bolt", color: "bg-event text-white" },
  house: { icon: "house", color: "bg-[#8a5a33] text-white" },
  sniff: { icon: "nose", color: "bg-virus text-black" },
  item: { icon: "card", color: "bg-spawn text-white" },
  give: { icon: "people", color: "bg-spawn text-white" },
  block: { icon: "shield", color: "bg-spawn text-white" },
  infect: { icon: "heart", color: "bg-virus text-black" },
  kill: { icon: "skull", color: "bg-blood text-white" },
  blocked: { icon: "cross", color: "bg-[#8a5a33] text-white" },
  skill: { icon: "dna", color: "bg-virus text-black" },
  escape: { icon: "door", color: "bg-gate text-black" },
  announce: { icon: "pin", color: "bg-gate text-black" },
  over: { icon: "check", color: "bg-gate text-black" },
};

/** One picture for each kind of thing that can happen. */
export function EntryIcon({ entry }: { entry: LogEntry }) {
  const { icon, color } = LOOKS[entry.type];
  return (
    <span className={`grid size-8 shrink-0 place-items-center rounded-md border-2 border-black ${color}`}>
      <Icon name={icon} className="size-4.5" />
    </span>
  );
}
