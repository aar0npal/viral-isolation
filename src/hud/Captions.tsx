import { useEffect, useState } from "react";
import { onCaption } from "../audio/audio";

const SHOWN_MS = 2600;
const MOST = 3;

/** Sounds, written down. */
export function Captions() {
  const [lines, setLines] = useState<{ id: number; text: string }[]>([]);
  useEffect(() => {
    let id = 0;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const stop = onCaption((text) => {
      const line = { id: ++id, text };
      setLines((all) => [...all, line].slice(-MOST));
      const timer = setTimeout(() => {
        timers.delete(timer);
        setLines((all) => all.filter((other) => other !== line));
      }, SHOWN_MS);
      timers.add(timer);
    });
    return () => {
      stop();
      for (const timer of timers) clearTimeout(timer);
    };
  }, []);

  return (
    <ul
      aria-label="Sounds"
      className="pointer-events-none absolute bottom-full left-3 mb-3 grid justify-items-start gap-1 text-lg leading-tight"
    >
      {lines.map(({ id, text }) => (
        <li key={id} className="animate-rise rounded-sm bg-black/80 px-2 py-0.5">
          [{text}]
        </li>
      ))}
    </ul>
  );
}
