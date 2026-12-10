import type { CSSProperties } from "react";
import { useReducedMotion } from "./useMedia";

const COLORS = ["#ffbf3f", "#7ac8ff", "#6fe04f", "#ff6a5e", "#f4efe6", "#9d6bff"];
const PIECES = 48;

/** Spreads the pieces like chance would, but the same way every time. */
const spread = (i: number, step: number) => (i * step) % 1;

/** Paper that falls once over whatever holds it. Only transforms move, so it costs a phone almost nothing. */
export function Confetti() {
  if (useReducedMotion()) return null;
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden [container-type:size]">
      {Array.from({ length: PIECES }, (_, i) => (
        <span
          key={i}
          className="animate-confetti absolute -top-4 h-3.5 w-2"
          style={
            {
              left: `${spread(i, 0.618) * 100}%`,
              background: COLORS[i % COLORS.length],
              borderRadius: i % 4 === 0 ? "50%" : 1,
              animationDelay: `${300 + spread(i, 0.377) * 1100}ms`,
              animationDuration: `${2200 + spread(i, 0.731) * 1600}ms`,
              "--drift": `${(spread(i, 0.271) - 0.5) * 160}px`,
              "--turns": `${360 + spread(i, 0.913) * 900}deg`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
