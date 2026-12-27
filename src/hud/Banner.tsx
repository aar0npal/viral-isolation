import type { CSSProperties } from "react";
import type { GameView, LogEntry } from "../engine";
import { EVENT_INFO } from "../engine";
import { describe, explain } from "../ui/describe";
import { Key } from "../ui/Key";
import { Portrait } from "../ui/Portrait";
import { useShortcut } from "../ui/useShortcut";

const TOKEN_ART: Partial<Record<string, string>> = { boulder: "boulder", tree: "tree", rat: "rat" };

function artFor(entry: LogEntry) {
  if (entry.type === "event" && TOKEN_ART[entry.event]) return `/tokens/${TOKEN_ART[entry.event]}.webp`;
  if (entry.type === "skill") return `/skills/${entry.skill}.webp`;
  if (entry.type === "blocked") return `/tokens/${entry.obstacle}.webp`;
  return null;
}

interface BannerProps {
  entry: LogEntry;
  view: GameView;
  /** How long it stays, in milliseconds. */
  time: number;
  onClose: () => void;
}

/** Dramatic moments, one at a time, over the board. The bots wait until it is gone. */
export function Banner({ entry, view, time, onClose }: BannerProps) {
  useShortcut("next", onClose);
  const player = "player" in entry ? view.players[entry.player] : undefined;
  const bad = entry.type === "infect" || entry.type === "kill";
  const art = artFor(entry);
  return (
    <div
      className="animate-banner pointer-events-none absolute inset-x-3 bottom-full mb-4 flex justify-center"
      style={{ "--time": `${time}ms` } as CSSProperties}
    >
      <button
        type="button"
        onClick={onClose}
        className={`shadow-ink pointer-events-auto relative flex max-w-xl items-center gap-4 overflow-hidden rounded-lg border-2 border-black py-3 pr-5 pl-4 phone:gap-3 phone:py-1.5 phone:pr-3 phone:pl-2 text-left ${bad ? "bg-[#4a0d10]" : "bg-night"}`}
      >
        {art ? (
          <img src={art} alt="" className="size-16 phone:size-11" />
        ) : (
          player && <Portrait player={player} className="size-16 phone:size-11" />
        )}
        <span>
          {entry.type === "event" && player && <span className="text-bone/75 block leading-tight">{player.name}</span>}
          <span className="block text-3xl leading-tight font-bold phone:text-xl">
            {entry.type === "event" ? EVENT_INFO[entry.event].name : describe(entry, view)}
          </span>
          <span className="text-bone/85 block phone:text-base phone:leading-tight">{explain(entry)}</span>
        </span>
        <Key name="next" />
        <span aria-hidden className="animate-drain bg-gate absolute inset-x-0 bottom-0 h-1 origin-left" />
      </button>
    </div>
  );
}
