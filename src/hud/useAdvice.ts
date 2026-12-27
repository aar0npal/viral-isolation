import { useMemo, useState } from "react";
import type { GameView, PlayerId } from "../engine";
import { useShortcut } from "../ui/useShortcut";
import type { Advice } from "./advice";
import { advise } from "./advice";

/** Advice for one whole turn: asked for once, it goes along from the cards to the dice to the last step. */
export function useAdvice(view: GameView | null, acting: PlayerId | null) {
  /** The log entry of the turn they want help with. */
  const [helped, setHelped] = useState<number | null>(null);
  const turn = view?.log.findLast((entry) => entry.type === "turn")?.id ?? null;
  const on = acting !== null && helped === turn;
  const advice: Advice | null = useMemo(() => (on && view ? advise(view, acting) : null), [on, view, acting]);
  const toggle = () => setHelped(on ? null : turn);
  useShortcut("advice", acting ? toggle : null);
  return { advice, toggle, stop: () => setHelped(null) };
}
