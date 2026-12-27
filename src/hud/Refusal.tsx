import { useEffect, useEffectEvent } from "react";
import { Icon } from "../ui/Icon";

/** Long enough to read two short sentences. */
const SHOW_MS = 4500;

/** Pops up when a player tries something the rules forbid, and says why. */
export function Refusal({ why, onClose }: { why: string; onClose: () => void }) {
  const close = useEffectEvent(onClose);
  useEffect(() => {
    const timer = setTimeout(() => close(), SHOW_MS);
    return () => clearTimeout(timer);
  }, []);
  return (
    <div role="alert" className="pointer-events-none absolute inset-x-0 top-[30%] z-20 flex justify-center px-4">
      <button
        type="button"
        onClick={onClose}
        className="animate-panel bg-night shadow-ink pointer-events-auto flex max-w-md items-center gap-4 rounded-lg border-2 border-black p-4 text-left"
      >
        <span className="bg-blood grid size-12 shrink-0 place-items-center rounded-full border-2 border-black text-2xl text-white">
          <Icon name="close" />
        </span>
        <span>
          <strong className="block text-2xl leading-tight">Not allowed</strong>
          <span className="text-bone/85 block text-xl leading-tight">{why}</span>
        </span>
      </button>
    </div>
  );
}
