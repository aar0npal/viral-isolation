import { useState } from "react";
import type { GameView } from "../engine";
import { describe, explain } from "../ui/describe";
import { EntryIcon } from "./EntryIcon";
import { isNews } from "./news";

const LINES = 4;

/** The last things that happened. Each line stays a while after its banner. Tap for the whole log. */
export function Feed({ view, onOpen }: { view: GameView; onOpen: () => void }) {
  const [since] = useState(() => view.log.at(-1)?.id ?? 0);
  const lines = view.log.filter((entry) => entry.id > since && isNews(entry)).slice(-LINES);
  if (lines.length === 0) return null;
  return (
    <ul aria-live="polite" aria-label="What just happened" className="grid w-60 gap-1 sm:w-72">
      {lines.map((entry) => (
        // Phones have room for two.
        <li key={entry.id} className="animate-note max-sm:nth-last-[n+3]:hidden">
          <button
            type="button"
            onClick={onOpen}
            className="bg-night/90 flex w-full items-start gap-2 rounded-md border-2 border-black p-1.5 pr-2.5 text-left text-base leading-tight"
          >
            <EntryIcon entry={entry} />
            <span>
              <span className="block font-semibold">{describe(entry, view)}</span>
              <span className="text-bone/75 block max-sm:hidden">{explain(entry)}</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
