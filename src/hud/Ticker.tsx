import type { GameView } from "../engine";
import { describe } from "../ui/describe";
import { Icon } from "../ui/Icon";
import { EntryIcon } from "./EntryIcon";
import { isNews } from "./news";

/** The last thing that happened, on one line above the buttons of a phone. Tap for the whole log. */
export function Ticker({ view, onOpen }: { view: GameView; onOpen: () => void }) {
  const entry = view.log.findLast(isNews);
  return (
    <button
      type="button"
      aria-label="Game log"
      onClick={onOpen}
      className="border-slate hidden min-h-11 w-full items-center gap-2 border-b-2 px-3 text-left text-base leading-tight phone:flex"
    >
      {entry && <EntryIcon entry={entry} />}
      <span key={entry?.id} className="animate-fade min-w-0 grow truncate">
        {entry ? describe(entry, view) : "The night begins."}
      </span>
      <Icon name="list" className="text-fog size-5" />
    </button>
  );
}
