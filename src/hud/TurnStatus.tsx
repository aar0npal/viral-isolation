import { useEffect } from "react";
import { sfx } from "../audio/audio";
import type { GameView, Player } from "../engine";
import { currentPlayer, isSurvivor, legalSteps, mayEnter } from "../engine";
import type { SessionSnapshot } from "../session/session";
import { Portrait } from "../ui/Portrait";
import { useTimeLeft } from "./useTimeLeft";

/** Nobody likes a clock over their shoulder, so it only shows near the end. */
const SHOW_BELOW_S = 30;
const TICK_BELOW_S = 10;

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
  if (me.infected) return mayEnter(view, me) ? "Find a cure, or somebody with one" : "Find somebody with a cure";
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
  clock: SessionSnapshot["clock"];
}

/** Your turn, for as long as it lasts, and what the table waits for when the board does not show it. */
export function TurnStatus({ view, me, shared, clock }: TurnStatusProps) {
  const seconds = useTimeLeft(clock?.at ?? null);
  const late = seconds !== null && seconds <= SHOW_BELOW_S;
  const hurry = me !== null && seconds !== null && seconds > 0 && seconds <= TICK_BELOW_S ? seconds : null;
  useEffect(() => {
    if (hurry !== null) sfx.play("tick");
  }, [hurry]);
  const botPlays = clock !== null && clock.at === null;

  // Dots over their head or the steps they have left say the rest.
  const visible = late || botPlays || view.phase.kind === "defend";
  if (!me && !visible) return <p className="sr-only">{waitingFor(view)}</p>;
  if (!me)
    return (
      <div className="bg-night/90 animate-fade flex items-center gap-2 rounded-full border-2 border-black py-1 pr-4 pl-1.5">
        <Portrait player={currentPlayer(view)} className="size-8" />
        <p className="text-lg leading-tight font-semibold">
          {botPlays ? `A bot moves for ${view.players[clock.who]!.name}` : waitingFor(view)}
        </p>
        {late && <span className="text-gate text-lg font-bold tabular-nums">{seconds}</span>}
      </div>
    );
  const viral = me.role === "viral";
  // A phone has no room to repeat what the buttons and the steps on the board say.
  const plain = !shared && !visible && (view.phase.kind === "ready" || view.phase.kind === "moving");
  return (
    <div
      key={me.id}
      className={`${plain ? "phone:hidden short:hidden" : ""} animate-rise shadow-ink flex items-center gap-3 rounded-full border-3 border-black py-1 pr-5 pl-1.5 text-black ${viral ? "bg-virus" : "bg-gate"}`}
    >
      <Portrait player={me} className="size-11" />
      <div className="leading-none">
        <p className="font-title text-2xl leading-none sm:text-3xl">{shared ? me.name : "Your turn"}</p>
        <p className="mt-0.5 text-lg leading-none font-bold tabular-nums">
          {botPlays ? "A bot moves for you. Take over!" : advice(view, me)}
        </p>
      </div>
      {late && (
        <span
          role="timer"
          aria-label={`${seconds} seconds left`}
          className={`-mr-3 grid size-11 place-items-center rounded-full border-3 border-black text-2xl font-bold tabular-nums ${seconds <= 10 ? "bg-blood text-white" : "bg-bone"}`}
        >
          {seconds}
        </span>
      )}
    </div>
  );
}
