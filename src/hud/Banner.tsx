import type { GameView, LogEntry } from "../engine";
import { EVENT_INFO, SKILLS } from "../engine";
import { describe } from "../ui/describe";
import { Portrait } from "../ui/Portrait";

const TOKEN_ART: Partial<Record<string, string>> = { boulder: "boulder", tree: "tree", rat: "rat" };

/** Dramatic moments, one at a time, in the middle of the board. */
export function Banner({ entry, view }: { entry: LogEntry; view: GameView }) {
  const player = "player" in entry ? view.players[entry.player] : undefined;
  const bad = entry.type === "infect" || entry.type === "kill";
  const title = entry.type === "event" ? EVENT_INFO[entry.event].name : describe(entry, view);
  const text =
    entry.type === "event" ? EVENT_INFO[entry.event].text : entry.type === "skill" ? SKILLS[entry.skill].effect : null;
  const art =
    entry.type === "event"
      ? TOKEN_ART[entry.event]
        ? `/tokens/${TOKEN_ART[entry.event]}.webp`
        : null
      : entry.type === "skill"
        ? `/skills/${entry.skill}.webp`
        : entry.type === "blocked"
          ? `/tokens/${entry.obstacle}.webp`
          : null;

  return (
    <div
      key={entry.id}
      className="animate-banner pointer-events-none absolute inset-x-4 bottom-full mb-4 flex justify-center"
    >
      <div
        className={`shadow-ink flex max-w-xl items-center gap-4 rounded-lg border-2 border-black px-5 py-3 ${bad ? "bg-[#4a0d10]" : "bg-night"}`}
      >
        {art ? (
          <img src={art} alt="" className="size-16" />
        ) : (
          player && <Portrait player={player} className="size-16" />
        )}
        <div>
          <p className="text-2xl leading-tight font-bold sm:text-3xl">{title}</p>
          {text && <p className="text-bone/80">{text}</p>}
        </div>
      </div>
    </div>
  );
}
