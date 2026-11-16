import type { PointerEvent, ReactNode } from "react";
import { useEffect, useRef, useState } from "react";

interface DialogProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}

/**
 * One dialog for the whole app, built on the native element.
 * The browser gives us focus trapping, Escape and the backdrop for free.
 */
export function Dialog({ title, onClose, children, wide = false }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const [leaving, setLeaving] = useState(false);
  const leave = () => setLeaving(true);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        leave();
      }}
      onPointerDown={(event) => {
        if (event.target === ref.current && !holds(ref.current, event)) leave();
      }}
      onAnimationEnd={(event) => {
        if (leaving && event.target === ref.current) onClose();
      }}
      className={`bg-night text-bone shadow-ink m-auto max-h-[88dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-lg border-2 border-black p-5 backdrop:bg-black/70 backdrop:transition-opacity ${leaving ? "animate-sink backdrop:opacity-0" : "animate-panel backdrop:animate-fade"} ${wide ? "max-w-3xl" : "max-w-md"}`}
    >
      <div className="mb-3 flex items-start justify-between gap-4">
        <h2 className="text-3xl font-bold">{title}</h2>
        <button
          type="button"
          onClick={leave}
          aria-label="Close"
          className="hover:bg-slate -mt-1 -mr-2 grid size-11 place-items-center rounded-md text-2xl"
        >
          <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
            <path d="M2 2l12 12M14 2L2 14" />
          </svg>
        </button>
      </div>
      {children}
    </dialog>
  );
}

/** The dark area around a dialog belongs to the dialog too, so only its box tells the two apart. */
function holds(dialog: HTMLDialogElement, { clientX: x, clientY: y }: PointerEvent) {
  const { left, right, top, bottom } = dialog.getBoundingClientRect();
  return x >= left && x <= right && y >= top && y <= bottom;
}
