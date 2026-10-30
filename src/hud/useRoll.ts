import { useEffect, useState } from "react";
import type { GameView, LogEntry } from "../engine";
import { ROLL_MS } from "../scene/Dice3D";

export type Roll = Extract<LogEntry, { type: "roll" }>;

/** The newest roll of this visit, and whether its dice still tumble. */
export function useRoll(view: GameView | null) {
  const roll = view?.log.findLast((entry) => entry.type === "roll");
  const id = roll?.id ?? 0;
  const [landed, setLanded] = useState(id);
  useEffect(() => {
    if (id === landed) return;
    const timer = setTimeout(() => setLanded(id), ROLL_MS);
    return () => clearTimeout(timer);
  }, [id, landed]);
  return { roll, rolling: id > landed };
}
