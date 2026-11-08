import type { ReactNode } from "react";
import { useState } from "react";
import { TIPS } from "./tips";

interface LoadingProps {
  /** Shown under the progress bar, like who is about to play. */
  children?: ReactNode;
  label?: string;
  /** Covers what is behind it from the first frame on. */
  solid?: boolean;
  /** Fades the screen out. `onGone` follows when it can be removed. */
  done?: boolean;
  onGone?: () => void;
}

/** Covers the screen while a page or the village loads, and teaches one thing meanwhile. */
export function Loading({ label = "Loading", solid = false, done = false, onGone, children }: LoadingProps) {
  const [tip] = useState(() => TIPS[Math.floor(Math.random() * TIPS.length)]!);
  return (
    <div
      className={`bg-ink fixed inset-0 z-30 grid place-items-center p-6 transition-opacity duration-500 ease-out ${done ? "pointer-events-none opacity-0" : solid ? "" : "animate-fade"}`}
      aria-hidden={done}
      onTransitionEnd={onGone}
    >
      <div className="grid max-w-md justify-items-center gap-6 text-center landscape:max-w-2xl landscape:grid-cols-[auto_1fr] landscape:text-left">
        <img
          src={`/cards/${tip.card}.webp`}
          alt=""
          className="animate-deal shadow-ink w-32 rounded-lg border-2 border-black sm:w-44"
        />
        <div className="grid gap-4">
          <p className="min-h-20 text-2xl text-balance">{tip.text}</p>
          <div className="bg-night h-3 overflow-hidden rounded-full border-2 border-black">
            <div className="animate-crawl bg-blood h-full w-2/5 rounded-full" />
          </div>
          <output className="text-bone/75">{label}…</output>
          {children}
        </div>
      </div>
    </div>
  );
}
