import type { GameView, Player } from "../engine";
import { dangerLevel } from "./useSession";

const cover = "pointer-events-none absolute inset-0";

interface EdgesProps {
  view: GameView;
  /** Whose turn lights up the frame, if it is somebody at this screen. */
  turn: Player | null;
}

/** Colours the edges of the screen: green for the Viral, red for danger, and a frame on your turn. */
export function Edges({ view, turn }: EdgesProps) {
  const viewer = view.viewer ? view.players[view.viewer] : null;
  const lastTurn = view.log.findLast((entry) => entry.type === "turn");
  return (
    <div aria-hidden>
      {viewer?.role === "viral" && view.phase.kind !== "over" && (
        <div className={`animate-fade bg-radial from-transparent from-45% to-[#2f7a1f]/45 ${cover}`} />
      )}
      <div
        className={`bg-radial from-transparent from-50% to-[#c4161c] transition-opacity duration-700 ${cover}`}
        style={{ opacity: dangerLevel(view) * 0.45 }}
      />
      {turn && (
        <div
          key={lastTurn?.id}
          className={`animate-glow border-4 ${cover} ${turn.role === "viral" ? "border-virus" : "border-gate"}`}
        />
      )}
    </div>
  );
}
