import { useState } from "react";
import type { GameView } from "../engine";
import { ANNOUNCE_ROUND, survivors } from "../engine";

/** The night is over after this many rounds, as far as the sky is concerned. */
const MIDNIGHT = 11;
const ARC = { left: 14, width: 92, top: 10, height: 30 };

/** Says that a new round has begun, and how late it is. */
export function RoundCard({ view }: { view: GameView }) {
  const [since] = useState(() => view.log.at(-1)?.id ?? 0);
  const entry = view.log.findLast(({ type }) => type === "round");
  if (!entry || entry.id <= since || entry.round < 2) return null;
  const left = view.announced ? 0 : (ANNOUNCE_ROUND[survivors(view).length] ?? 0) - entry.round;
  return (
    <div
      key={entry.id}
      aria-hidden
      className="animate-balloon pointer-events-none absolute inset-x-0 top-[22%] flex max-sm:top-[40%] justify-center"
    >
      <div className="bg-night/90 shadow-ink grid justify-items-center rounded-lg border-2 border-black px-6 pt-1 pb-2">
        <Sky late={Math.min(1, (entry.round - 1) / MIDNIGHT)} />
        <p className="font-title text-4xl leading-none text-white">Round {entry.round}</p>
        {left > 0 && (
          <p className="text-bone/75 mt-1 text-base leading-none">
            {left === 1 ? "Keycards are read out next round" : `Keycards are read out in ${left} rounds`}
          </p>
        )}
      </div>
    </div>
  );
}

/** The moon climbs from the left at dusk to the top at midnight. */
function Sky({ late }: { late: number }) {
  const angle = Math.PI * (1 - late * 0.5);
  const x = ARC.left + ARC.width / 2 + (Math.cos(angle) * ARC.width) / 2;
  const y = ARC.top + ARC.height - Math.sin(angle) * ARC.height;
  return (
    <svg viewBox="0 0 120 44" className="w-30">
      <path
        d={`M${ARC.left} ${ARC.top + ARC.height}A${ARC.width / 2} ${ARC.height} 0 0 1 ${ARC.left + ARC.width} ${ARC.top + ARC.height}`}
        className="stroke-fog/50"
        fill="none"
        strokeWidth="2"
        strokeDasharray="1 6"
        strokeLinecap="round"
      />
      <path d="M4 41H116" className="stroke-fog/50" strokeWidth="2" />
      <circle cx={x} cy={y} r="8" className="fill-[#f3ead8] stroke-black" strokeWidth="2" />
      <circle cx={x + 3} cy={y - 2} r="1.8" className="fill-[#cfc4b0]" />
      <circle cx={x - 3} cy={y + 2.5} r="1.3" className="fill-[#cfc4b0]" />
    </svg>
  );
}
