import type { GameView, Player } from "../engine";
import { Icon } from "../ui/Icon";
import { changeSettings, useSettings } from "../ui/settings";
import { hintFor } from "./hints";

/** Explains the game while it happens. Each hint shows until the player closes it, once ever. */
export function Coach({ view, me }: { view: GameView; me: Player }) {
  const { seenHints } = useSettings();
  const hint = hintFor(view, me);
  if (!hint || seenHints.includes(hint.id)) return null;
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-full flex justify-center p-3">
      <div
        key={hint.id}
        className="animate-rise bg-bone text-ink shadow-ink pointer-events-auto flex max-w-lg items-center gap-2 rounded-lg border-2 border-black py-1 pr-1 pl-4"
      >
        <p className="text-xl leading-tight font-semibold">{hint.text}</p>
        <button
          type="button"
          aria-label="Got it"
          onClick={() => changeSettings({ seenHints: [...seenHints, hint.id] })}
          className="grid size-11 shrink-0 place-items-center rounded-md hover:bg-black/10"
        >
          <Icon name="close" className="size-5" />
        </button>
      </div>
    </div>
  );
}
