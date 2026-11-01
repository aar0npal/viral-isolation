import type { GameView, Player } from "../engine";
import { currentPlayer, isSurvivor, legalSteps } from "../engine";
import { Portrait } from "../ui/Portrait";

function advice(view: GameView, me: Player): string {
  const { phase } = view;
  if (phase.kind === "moving") {
    if (legalSteps(view).length === 0) return "Nowhere left to go";
    return `${phase.steps} ${phase.steps === 1 ? "step" : "steps"} left`;
  }
  if (phase.kind === "defend") return "Block the bite?";
  if (phase.kind === "push") return "Shove the Viral";
  if (phase.kind === "discard") return "Throw one card away";
  if (!isSurvivor(me)) return "Mutate, then roll";
  if (me.infected) return "Find somebody with a cure";
  return me.items.length > 0 ? "Play cards, then roll" : "Roll the dice";
}

function waitingFor(view: GameView) {
  if (view.phase.kind === "defend") return "The Viral attacks…";
  const { name } = currentPlayer(view);
  return view.phase.kind === "moving" ? `${name} is walking…` : `${name} is thinking…`;
}

interface TurnStatusProps {
  view: GameView;
  /** Whoever may act on this screen, if anybody may. */
  me: Player | null;
  /** Several people share this screen, so "you" says too little. */
  shared: boolean;
}

/** Says whose turn it is, for as long as it lasts. */
export function TurnStatus({ view, me, shared }: TurnStatusProps) {
  if (!me)
    return (
      <div className="bg-night/90 animate-fade flex items-center gap-2 rounded-full border-2 border-black py-1 pr-4 pl-1.5">
        <Portrait player={currentPlayer(view)} className="size-8" />
        <p className="text-lg leading-tight font-semibold">{waitingFor(view)}</p>
      </div>
    );
  const viral = me.role === "viral";
  return (
    <div
      key={me.id}
      className={`animate-rise shadow-ink flex items-center gap-3 rounded-full border-3 border-black py-1 pr-5 pl-1.5 text-black ${viral ? "bg-virus" : "bg-gate"}`}
    >
      <Portrait player={me} className="size-11" />
      <div className="leading-none">
        <p className="font-title text-2xl leading-none sm:text-3xl">{shared ? me.name : "Your turn"}</p>
        <p className="mt-0.5 text-lg leading-none font-bold tabular-nums">{advice(view, me)}</p>
      </div>
    </div>
  );
}
