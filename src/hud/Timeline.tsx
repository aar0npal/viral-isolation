import type { GameView } from "../engine";
import { describe } from "../ui/describe";
import { Icon } from "../ui/Icon";
import { Portrait } from "../ui/Portrait";
import type { Moment } from "./moments";
import { luckiest, timeline } from "./moments";

const TONES: Record<Moment["tone"], string> = {
  good: "bg-gate text-black",
  bad: "bg-blood text-white",
  plain: "bg-slate text-bone",
};

/** Several moments in one round sit on top of each other, a little apart. */
const nudge = (moments: Moment[], i: number) => moments.slice(0, i).filter((m) => m.round === moments[i]!.round).length;

/** The whole game at a glance: a row for each player, from the first round to the last. */
export function Timeline({ view }: { view: GameView }) {
  const lucky = luckiest(view);
  const place = (round: number) => `${((round - 0.5) / view.round) * 100}%`;
  return (
    <section aria-label="The story" className="bg-ink rounded-md border-2 border-black p-3">
      <ol className="grid gap-1.5">
        {timeline(view).map(({ id, moments }) => (
          <li key={id} className="flex items-center gap-3">
            <Portrait player={view.players[id]!} className="size-9 shrink-0" />
            <span className="sr-only">{view.players[id]!.name}</span>
            <ol className="bg-night relative h-9 grow rounded-md">
              <span aria-hidden className="bg-slate absolute inset-x-2 top-1/2 h-0.5" />
              {moments.map((moment, i) => {
                const text = `Round ${moment.round}: ${describe(moment.entry, view)}`;
                return (
                  <li
                    key={moment.id}
                    title={text}
                    className={`animate-stamp absolute top-1/2 -mt-3.5 -ml-3.5 grid size-7 place-items-center rounded-full border-2 border-black ${TONES[moment.tone]}`}
                    style={{
                      left: `calc(${place(moment.round)} + ${nudge(moments, i) * 10}px)`,
                      animationDelay: `${600 + moment.round * 60}ms`,
                    }}
                  >
                    <Icon name={moment.icon} className="size-4" />
                    <span className="sr-only">{text}</span>
                  </li>
                );
              })}
            </ol>
          </li>
        ))}
      </ol>
      <p aria-hidden className="text-bone/75 mt-1.5 ml-12 flex justify-between text-base leading-none">
        <span>Round 1</span>
        {view.round > 1 && <span>Round {view.round}</span>}
      </p>
      {lucky && (
        <p className="mt-3 text-center">
          <strong>{view.players[lucky.id]!.name}</strong> had the best dice: {lucky.average.toFixed(1)} on average.
        </p>
      )}
    </section>
  );
}
