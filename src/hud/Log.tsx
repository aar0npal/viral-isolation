import { Fragment } from "react";
import type { GameView } from "../engine";
import { describe, explain } from "../ui/describe";
import { Icon } from "../ui/Icon";
import { Portrait } from "../ui/Portrait";
import { EntryIcon } from "./EntryIcon";
import { byRound, lastSeen } from "./news";

/** Everything that happened, to read in peace. The newest is on top, like in a chat list. */
export function Log({ view, onClose }: { view: GameView; onClose: () => void }) {
  const missed = view.viewer ? lastSeen(view.log, view.viewer) : 0;
  const firstMissed = view.log.find((entry) => entry.id > missed && entry.type !== "turn" && entry.type !== "round");
  return (
    <aside
      aria-label="Game log"
      className="animate-panel bg-night shadow-ink absolute z-10 flex flex-col border-black max-sm:inset-x-0 max-sm:bottom-0 max-sm:max-h-[70dvh] max-sm:rounded-t-xl max-sm:border-t-3 sm:top-18 sm:right-3 sm:max-h-[70dvh] sm:w-96 sm:rounded-lg sm:border-2"
    >
      <header className="flex items-center justify-between border-b-2 border-black py-1 pr-1 pl-4">
        <h2 className="text-2xl font-bold">
          What happened <span className="text-bone/70 text-base font-medium">newest first</span>
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close the log"
          className="hover:bg-slate grid size-11 place-items-center rounded-md"
        >
          <Icon name="close" className="size-5" />
        </button>
      </header>
      <div className="overflow-y-auto overscroll-contain px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {byRound(view.log).map(({ round, entries }) => (
          <section key={round}>
            <h3 className="bg-night text-gate sticky top-0 py-1.5 text-xl font-bold">Round {round}</h3>
            <ol className="grid gap-1.5">
              {entries.map((entry) => (
                <Fragment key={entry.id}>
                  <li className="flex items-start gap-2 text-lg leading-tight">
                    <EntryIcon entry={entry} />
                    <span className="grow pt-1">
                      {describe(entry, view)}
                      <span className="text-bone/70 block text-base">{explain(entry)}</span>
                    </span>
                    {"player" in entry && <Portrait player={view.players[entry.player]!} className="size-8" />}
                  </li>
                  {entry === firstMissed && missed > 1 && (
                    <li className="text-gate before:bg-gate/50 after:bg-gate/50 flex items-center gap-2 text-base before:h-px before:grow after:h-px after:grow">
                      <span aria-hidden>↑</span> New since your last turn
                    </li>
                  )}
                </Fragment>
              ))}
            </ol>
          </section>
        ))}
      </div>
    </aside>
  );
}
