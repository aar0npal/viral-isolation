import type { GameView } from "../engine";
import { survivors, viral } from "../engine";
import { Button } from "../ui/Button";
import { Portrait } from "../ui/Portrait";

const count = (n: number, noun: string) => `${n} ${noun}${n === 1 ? "" : "s"}`;

interface ResultsProps {
  view: GameView;
  onAgain: (() => void) | null;
  onLeave: () => void;
}

export function Results({ view, onAgain, onLeave }: ResultsProps) {
  if (view.phase.kind !== "over") return null;
  const hunter = viral(view);
  const viralWon = view.phase.winner === "viral";
  const me = view.viewer ? view.players[view.viewer] : null;
  const iWon = me && (me.role === "viral" ? viralWon : me.escaped);

  return (
    <section
      aria-label="Results"
      className="animate-rise bg-night/95 absolute inset-0 z-20 grid place-items-center overflow-y-auto p-4"
    >
      <div className="w-full max-w-2xl">
        <h1 className={`font-title text-center text-5xl sm:text-7xl ${viralWon ? "text-virus" : "text-gate"}`}>
          {viralWon ? "The Viral wins" : "They got out"}
        </h1>
        <p className="mt-2 mb-6 text-center text-xl">
          {me ? (iWon ? "You won" : "You lost") : "Game over"} after {count(view.round, "round")}.
        </p>
        <ul className="grid gap-2">
          {survivors(view).map((s) => (
            <li key={s.id} className="bg-slate flex items-center gap-3 rounded-md border-2 border-black p-2 pr-4">
              <Portrait player={s} className="size-14" />
              <div className="grow">
                <p className="text-xl font-bold">{s.name}</p>
                <p className="text-bone/75 leading-tight">
                  {count(s.visited.length, "house")} searched, {count(s.cures, "cure")}, {count(s.cleanRounds, "round")}{" "}
                  healthy
                </p>
              </div>
              <p className={`text-xl font-bold ${s.escaped ? "text-gate" : "text-virus"}`}>
                {s.escaped ? "Escaped" : s.dead ? "Killed" : "Infected"}
              </p>
            </li>
          ))}
          <li className="bg-moss flex items-center gap-3 rounded-md border-2 border-black p-2 pr-4">
            <Portrait player={hunter} className="size-14" />
            <div className="grow">
              <p className="text-xl font-bold">{hunter.name}</p>
              <p className="text-bone/75 leading-tight">
                {count(hunter.infections, "infection")}, {count(hunter.kills, "kill")},{" "}
                {count(hunter.skills.length, "skill")}
              </p>
            </div>
          </li>
        </ul>
        <div className="mt-6 flex justify-center gap-3">
          {onAgain && (
            <Button variant="primary" onClick={onAgain}>
              Play again
            </Button>
          )}
          <Button onClick={onLeave}>Main menu</Button>
        </div>
      </div>
    </section>
  );
}
