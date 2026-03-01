import { useEffect, useRef } from "react";
import type { GameView } from "../engine";
import { describe } from "../ui/describe";

export function Log({ view }: { view: GameView }) {
  const end = useRef<HTMLLIElement>(null);
  const newest = view.log.at(-1)?.id;
  useEffect(() => {
    // Newer browsers return a promise here, and React would mistake that for a cleanup function.
    void end.current?.scrollIntoView({ block: "end" });
    // oxlint-disable-next-line react/exhaustive-effect-dependencies -- scrolls whenever a line is added
  }, [newest]);

  return (
    <ol
      aria-live="polite"
      aria-label="Game log"
      className="max-h-52 space-y-0.5 overflow-y-auto pr-2 text-base leading-tight"
    >
      {view.log
        .filter((entry) => entry.type !== "turn")
        .map((entry) => (
          <li
            key={entry.id}
            className={
              entry.type === "round"
                ? "text-gate pt-1.5 font-bold"
                : entry.type === "infect" || entry.type === "kill"
                  ? "text-[#ff8a86]"
                  : "text-bone/85"
            }
          >
            {describe(entry, view)}
          </li>
        ))}
      <li ref={end} aria-hidden />
    </ol>
  );
}
