import type { CSSProperties } from "react";
import type { LogEntry } from "../engine";

type Find = Extract<LogEntry, { type: "house" }>;

/** The card that was in the house, turned over in the middle of the screen. */
export function FoundCard({ find, card, time }: { find: Find; card: string; time: number }) {
  return (
    <div
      style={{ "--time": `${time}ms` } as CSSProperties}
      className="pointer-events-none absolute inset-0 grid place-content-center justify-items-center gap-3 pb-[18dvh]"
    >
      <div className="animate-reveal perspective-distant">
        <div className="animate-flip relative w-44 transform-3d sm:w-56 short:w-28">
          <img src={`/cards/${card}.webp`} alt="" className="shadow-ink w-full rounded-xl border-3 border-black" />
          <div className="bg-blood absolute inset-0 grid rotate-y-180 place-items-center rounded-xl border-3 border-black backface-hidden">
            <span className="font-title text-3xl text-white">Viral</span>
          </div>
        </div>
      </div>
      <p className="animate-banner bg-night shadow-ink rounded-md border-2 border-black px-4 py-1.5 text-2xl font-bold">
        {find.found === "keycard" ? "Your keycard" : `In house ${find.house}`}
      </p>
    </div>
  );
}
