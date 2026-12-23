import { useEffect, useRef, useState } from "react";
import type { ShoutId } from "../session/shouts";
import { SHOUT_IDS, SHOUT_REST_MS, SHOUTS } from "../session/shouts";
import { Button } from "../ui/Button";
import { Icon } from "../ui/Icon";
import { useKey, useShortcut } from "../ui/useShortcut";

/** A few words for the others at an online table. */
export function Shouts({ onShout }: { onShout: (shout: ShoutId) => void }) {
  const [open, setOpen] = useState(false);
  const [resting, setResting] = useState(false);
  const call = (shout: ShoutId) => {
    onShout(shout);
    setOpen(false);
    setResting(true);
    setTimeout(() => setResting(false), SHOUT_REST_MS);
  };
  const list = useRef<HTMLUListElement>(null);
  useShortcut("shout", resting ? null : () => setOpen(!open));
  useKey("Escape", open ? () => setOpen(false) : null);
  // Whoever opened it with a key can go on with Tab and Enter.
  useEffect(() => {
    if (open) list.current?.querySelector("button")?.focus();
  }, [open]);
  return (
    <div className="relative">
      <Button
        className="min-w-11 px-2.5"
        aria-label="Call out to the others"
        aria-expanded={open}
        disabled={resting}
        onClick={() => setOpen(!open)}
      >
        <Icon name="chat" />
      </Button>
      {open && (
        <ul
          ref={list}
          className="animate-rise bg-night shadow-ink absolute top-full right-0 z-10 mt-2 grid w-72 grid-cols-2 gap-1.5 rounded-md border-2 border-black p-2 max-sm:top-0 max-sm:right-full max-sm:mt-0 max-sm:mr-2"
        >
          {SHOUT_IDS.map((shout) => (
            <li key={shout}>
              <Button className="w-full px-2 text-lg" onClick={() => call(shout)}>
                {SHOUTS[shout]}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
