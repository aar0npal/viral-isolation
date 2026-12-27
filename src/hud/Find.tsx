import type { CSSProperties } from "react";
import type { Player } from "../engine";
import { Portrait } from "../ui/Portrait";

interface FoundCardProps {
  card: string;
  caption: string;
  time: number;
  /** Who gave it. Their card comes wrapped, in a turning star of light. */
  giver?: Player | undefined;
}

/** A card you just got, turned over in the middle of the screen. */
export function FoundCard({ card, caption, time, giver }: FoundCardProps) {
  return (
    <div
      style={{ "--time": `${time}ms` } as CSSProperties}
      className="pointer-events-none absolute inset-0 grid place-content-center justify-items-center gap-3 overflow-hidden pb-[18dvh]"
    >
      <div className="animate-reveal relative perspective-distant">
        {giver && (
          <div
            aria-hidden
            className="absolute top-1/2 left-1/2 size-136 -translate-1/2 animate-[spin_14s_linear_infinite] rounded-full bg-[repeating-conic-gradient(#ffe14a66_0_10deg,transparent_10deg_24deg)] mask-[radial-gradient(closest-side,#000_35%,transparent)] short:size-72"
          />
        )}
        <div className="animate-flip relative w-44 transform-3d sm:w-56 short:w-28">
          <img src={`/cards/${card}.webp`} alt="" className="shadow-ink w-full rounded-xl border-3 border-black" />
          <div className="bg-blood absolute inset-0 grid rotate-y-180 place-items-center rounded-xl border-3 border-black backface-hidden">
            {giver ? <Ribbon /> : <span className="font-title text-3xl text-white">Viral</span>}
          </div>
        </div>
      </div>
      <p className="animate-banner bg-night shadow-ink flex items-center gap-2 rounded-md border-2 border-black px-4 py-1.5 text-2xl font-bold">
        {giver && <Portrait player={giver} className="-ml-1.5 size-9" />}
        {caption}
      </p>
    </div>
  );
}

const Ribbon = () => (
  <svg viewBox="0 0 100 140" className="size-full" aria-hidden>
    <path d="M42 0h16v140H42zM0 56h100v16H0z" fill="#e2d940" stroke="#050407" strokeWidth="2.5" />
    <path
      d="M50 64C38 40 16 40 20 54s20 14 30 10c10 4 26 4 30-10S62 40 50 64z"
      fill="#e2d940"
      stroke="#050407"
      strokeWidth="3"
    />
  </svg>
);
