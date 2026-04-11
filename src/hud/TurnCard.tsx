import type { GameView, Player } from "../engine";
import { Portrait } from "../ui/Portrait";

/** Sweeps across the screen when a person's turn starts. Restart it with a new key. */
export function TurnCard({ player, view }: { player: Player; view: GameView }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-[30%] overflow-hidden">
      <div
        className={`animate-sweep flex items-center justify-center gap-4 border-y-3 border-black py-2 ${player.role === "viral" ? "bg-virus" : "bg-gate"}`}
      >
        <Portrait player={player} className="size-16 sm:size-20" />
        <p className="font-title text-4xl leading-none text-black sm:text-6xl">
          {player.id === view.viewer ? "Your turn" : player.name}
        </p>
      </div>
    </div>
  );
}
