import { useState } from "react";
import type { ItemId, Survivor } from "../engine";
import { ITEMS } from "../engine";
import { Button } from "../ui/Button";
import { Dialog } from "../ui/Dialog";
import { KeyCap } from "../ui/Key";
import { QuestionMark, WhyNot } from "../ui/WhyNot";
import { useMedia } from "../ui/useMedia";
import { useKey } from "../ui/useShortcut";

interface HandProps {
  survivor: Survivor;
  /** Returns the action for a card, or null when it cannot be played now. */
  onPlay: (item: ItemId) => (() => void) | null;
  /** Why a card cannot be played now. */
  whyNot: (item: ItemId) => string;
  /** Tells a player who tried it anyway. */
  onRefuse: (why: string) => void;
  verb?: string;
}

/** The real cards from the box. Playable ones lift; the rest stay flat but readable. */
export function Hand({ survivor, onPlay, whyNot, onRefuse, verb = "Use" }: HandProps) {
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
          const refuse = () => onRefuse(whyNot(item));
          const { name, effect, when } = ITEMS[item];
          return (
            <li key={key} className="animate-rise group relative">
              <CardKey number={i + 1} play={play} refuse={refuse} />
              <button
                type="button"
                onClick={touch ? () => setReading(item) : (play ?? refuse)}
                aria-label={`${touch ? "Read" : play ? verb : "Not allowed now:"} ${name}. ${effect} ${play ? `${when}.` : whyNot(item)}`}
                className={`block rounded-md border-2 transition-transform duration-200 ease-out ${play ? "border-gate pointer-fine:hover:-translate-y-3" : "border-black"}`}
              >
                <img
                  src={`/cards/${item}.webp`}
                  alt=""
                  className={`w-14 rounded-sm sm:w-24 short:w-12 ${play ? "" : "brightness-60"}`}
                />
                {!play && <QuestionMark className="absolute -top-2 -right-1.5" />}
              </button>
              <span className="bg-ink pointer-events-none absolute bottom-full left-0 [.flex-row-reverse_&]:right-0 [.flex-row-reverse_&]:left-auto z-10 mb-5 hidden w-64 rounded-md border-2 border-black p-2.5 text-base leading-tight pointer-fine:group-hover:block">
                <strong className="block text-lg">{name}</strong>
                {effect} <span className="text-fog">{when}.</span>
                {!play && (
                  <span className="mt-2 block border-t-2 border-black pt-2">
                    <strong className="text-gate">Not allowed now.</strong> {whyNot(item)}
                  </span>
                )}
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
          why={whyNot(reading)}
          onClose={() => setReading(null)}
        />
      )}
    </>
  );
}

interface CardDialogProps {
  item: ItemId;
  verb: string;
  play: (() => void) | null;
  /** Why it cannot be played, if it cannot. */
  why: string;
  onClose: () => void;
}

function CardDialog({ item, verb, play, why, onClose }: CardDialogProps) {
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
          {play ? (
            <Button
              variant="primary"
              className="min-h-14 text-2xl"
              onClick={() => {
                play();
                onClose();
              }}
            >
              {verb}
            </Button>
          ) : (
            <WhyNot why={why} align="fill" className="min-h-14 text-2xl">
              Not allowed
            </WhyNot>
          )}
        </div>
      </div>
    </Dialog>
  );
}

const DIGITS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"] as const;

interface CardKeyProps {
  number: number;
  play: (() => void) | null;
  refuse: () => void;
}

/** The number key that plays a card, shown above it. */
function CardKey({ number, play, refuse }: CardKeyProps) {
  const digit = DIGITS[number - 1];
  useKey(digit ?? "9", digit ? (play ?? refuse) : null);
  return (
    play &&
    digit && (
      <span className="bg-ink pointer-events-none absolute -top-3 -right-1 z-10 hidden rounded-sm leading-none pointer-fine:block">
        <KeyCap>{digit}</KeyCap>
      </span>
    )
  );
}
