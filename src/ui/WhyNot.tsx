import type { ReactNode } from "react";
import { useId, useState } from "react";
import { buttonClass } from "./Button";

interface WhyNotProps {
  /** What the button would say if it worked. */
  children: ReactNode;
  why: string;
  className?: string;
  /** Where the reason lines up with the button, so it stays on the screen. */
  align?: keyof typeof ALIGN;
}

const ALIGN = { left: "left-0 w-max max-w-60", right: "right-0 w-max max-w-60", fill: "inset-x-0" };

/** A button that the rules forbid for now. Pointing at it or tapping it says why. */
export function WhyNot({ children, why, className = "", align = "left" }: WhyNotProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  return (
    <span className="group relative inline-grid">
      <button
        type="button"
        aria-describedby={id}
        className={buttonClass("ghost", `text-bone/60 ${className}`)}
        onClick={() => setOpen(!open)}
        onBlur={() => setOpen(false)}
      >
        {children}
        <QuestionMark />
      </button>
      <span
        id={id}
        role="tooltip"
        className={`bg-bone text-ink shadow-ink pointer-events-none absolute bottom-full z-20 mb-2 rounded-md border-2 border-black px-3 py-2 text-left text-lg leading-tight font-semibold ${ALIGN[align]} ${open ? "animate-rise block" : "hidden pointer-fine:group-hover:block"}`}
      >
        {why}
      </span>
    </span>
  );
}

export const QuestionMark = ({ className = "" }: { className?: string }) => (
  <span
    aria-hidden
    className={`bg-gate grid size-6 shrink-0 place-items-center rounded-full border-2 border-black text-base leading-none font-bold text-black ${className}`}
  >
    ?
  </span>
);
