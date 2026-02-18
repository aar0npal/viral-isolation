import type { ItemId, Survivor } from "../engine";
import { ITEMS } from "../engine";

interface HandProps {
  survivor: Survivor;
  /** Returns the action for a card, or null when it cannot be played now. */
  onPlay: (item: ItemId) => (() => void) | null;
  verb?: string;
}

/** The real cards from the box. Playable ones lift; the rest stay flat but readable. */
export function Hand({ survivor, onPlay, verb = "Use" }: HandProps) {
  const seen = new Map<ItemId, number>();
  const cards = survivor.items.map((item) => {
    const copy = (seen.get(item) ?? 0) + 1;
    seen.set(item, copy);
    return { item, key: `${item}-${copy}` };
  });

  return (
    <ul className="flex items-end gap-1.5" aria-label="Your cards">
      {Array.from({ length: survivor.keycards }, (_, i) => (
        <li key={`keycard-${i + 1}`}>
          <img src="/cards/keycard.webp" alt="Keycard" className="w-16 rounded-md border-2 border-black sm:w-24" />
        </li>
      ))}
      {cards.map(({ item, key }) => {
        const play = onPlay(item);
        const { name, effect, when } = ITEMS[item];
        return (
          <li key={key} className="animate-rise group relative">
            <button
              type="button"
              disabled={!play}
              onClick={play ?? undefined}
              aria-label={`${play ? verb : "Cannot use"} ${name}. ${effect} ${when}.`}
              className={`block rounded-md border-2 transition-transform duration-200 ease-out ${play ? "border-gate hover:-translate-y-3" : "border-black"}`}
            >
              <img
                src={`/cards/${item}.webp`}
                alt=""
                className={`w-16 rounded-sm sm:w-24 ${play ? "" : "brightness-60"}`}
              />
            </button>
            <span className="bg-ink pointer-events-none absolute bottom-full left-1/2 z-10 mb-5 hidden w-52 -translate-x-1/2 rounded-md border-2 border-black p-2.5 text-base leading-tight group-hover:block">
              <strong className="block text-lg">{name}</strong>
              {effect} <span className="text-fog">{when}.</span>
            </span>
          </li>
        );
      })}
      {cards.length === 0 && survivor.keycards === 0 && (
        <li className="text-bone/70 max-w-44 pb-2 text-base">No cards yet. Search a house to find some.</li>
      )}
    </ul>
  );
}
