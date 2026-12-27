import { useState } from "react";
import { getNode } from "../board/board";
import type { ItemId, Survivor } from "../engine";
import { ITEMS } from "../engine";
import { Button } from "../ui/Button";
import { Dialog } from "../ui/Dialog";
import { KeyCap } from "../ui/Key";
import { useMedia } from "../ui/useMedia";
import { useKey } from "../ui/useShortcut";

interface HandProps {
  survivor: Survivor;
  /** Returns the action for a card, or null when it cannot be played now. */
  onPlay: (item: ItemId) => (() => void) | null;
  verb?: string;
}

/** The real cards from the box. Playable ones lift; the rest stay flat but readable. */
export function Hand({ survivor, onPlay, verb = "Use" }: HandProps) {
  // A finger cannot hover to read a card, so a tap opens it first.
  const touch = useMedia("(hover: none)");
  const [reading, setReading] = useState<ItemId | null>(null);
  const seen = new Map<ItemId, number>();
  const cards = survivor.items.map((item) => {
    const copy = (seen.get(item) ?? 0) + 1;
    seen.set(item, copy);
    return { item, key: `${item}-${copy}` };
  });

  return (
    <>
      <ul
        className="mr-auto [.flex-row-reverse>&]:mr-0 [.flex-row-reverse>&]:ml-auto flex items-end gap-1.5"
        aria-label="Your cards"
      >
        {Array.from({ length: survivor.keycards }, (_, i) => (
          <li key={`keycard-${i + 1}`}>
            <img
              src="/cards/keycard.webp"
              alt="Keycard"
              className="w-14 rounded-md border-2 border-black sm:w-24 short:w-12"
            />
          </li>
        ))}
        {cards.map(({ item, key }, i) => {
          const play = onPlay(item);
          const { name, effect, when } = ITEMS[item];
          return (
            <li key={key} className="animate-rise group relative">
              <CardKey number={i + 1} play={play} />
              <button
                type="button"
                disabled={!play && !touch}
                onClick={touch ? () => setReading(item) : (play ?? undefined)}
                aria-label={`${touch ? "Read" : play ? verb : "Cannot use"} ${name}. ${effect} ${when}.`}
                className={`block rounded-md border-2 transition-transform duration-200 ease-out ${play ? "border-gate pointer-fine:hover:-translate-y-3" : "border-black"}`}
              >
                <img
                  src={`/cards/${item}.webp`}
                  alt=""
                  className={`w-14 rounded-sm sm:w-24 short:w-12 ${play ? "" : "brightness-60"}`}
                />
              </button>
              <span className="bg-ink pointer-events-none absolute bottom-full left-1/2 z-10 mb-5 hidden w-52 -translate-x-1/2 rounded-md border-2 border-black p-2.5 text-base leading-tight pointer-fine:group-hover:block">
                <strong className="block text-lg">{name}</strong>
                {effect} <span className="text-fog">{when}.</span>
              </span>
            </li>
          );
        })}
        {cards.length === 0 && survivor.keycards === 0 && (
          <li className="text-bone/70 pb-2 text-base phone:hidden">No cards yet. Houses hide some.</li>
        )}
      </ul>
      {reading && (
        <CardDialog
          item={reading}
          verb={verb}
          play={onPlay(reading)}
          indoors={getNode(survivor.pos).kind === "house"}
          onClose={() => setReading(null)}
        />
      )}
    </>
  );
}

/** Cards that wait until their owner is back outside. The Summoner does so only at some tables. */
const OUTSIDE: ReadonlySet<ItemId> = new Set<ItemId>(["swapper", "trap", "summoner"]);

interface CardDialogProps {
  item: ItemId;
  verb: string;
  play: (() => void) | null;
  /** Its owner stands in a house, where some cards do nothing. */
  indoors: boolean;
  onClose: () => void;
}

function CardDialog({ item, verb, play, indoors, onClose }: CardDialogProps) {
  const { name, effect, when } = ITEMS[item];
  return (
    <Dialog title={name} onClose={onClose}>
      <div className="flex gap-4">
        <img
          src={`/cards/${item}.webp`}
          alt=""
          className="animate-deal shadow-ink w-32 self-start rounded-lg border-2 border-black"
        />
        <div className="grid content-between gap-4">
          <div>
            <p className="text-xl">{effect}</p>
            <p className="text-bone/70 mt-2">{when}.</p>
          </div>
          <Button
            variant="primary"
            className="min-h-14 text-2xl"
            disabled={!play}
            onClick={() => {
              play?.();
              onClose();
            }}
          >
            {play ? verb : indoors && OUTSIDE.has(item) ? "Not inside a house" : "Not now"}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

const DIGITS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"] as const;

/** The number key that plays a card, shown above it. */
function CardKey({ number, play }: { number: number; play: (() => void) | null }) {
  const digit = DIGITS[number - 1];
  useKey(digit ?? "9", digit ? play : null);
  return (
    play &&
    digit && (
      <span className="bg-ink pointer-events-none absolute -top-3 -right-1 z-10 hidden rounded-sm leading-none pointer-fine:block">
        <KeyCap>{digit}</KeyCap>
      </span>
    )
  );
}
