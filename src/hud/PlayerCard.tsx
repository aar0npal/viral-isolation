import type { GameView, Player } from "../engine";
import { isSurvivor, SKILLS, viralDice } from "../engine";
import { describeLook } from "../session/characters";
import { Icon } from "../ui/Icon";
import { Portrait } from "../ui/Portrait";

const count = (n: number, noun: string) => `${n} ${noun}${n === 1 ? "" : "s"}`;

/** What everybody at the table may know about one player. */
function facts(player: Player, view: GameView): string[] {
  if (!isSurvivor(player)) {
    const skills = player.skills.map((id) => SKILLS[id].name).join(", ");
    return [
      `${count(player.points, "point")} to spend`,
      `Rolls ${viralDice(player)} dice`,
      count(player.infections, "infection"),
      skills ? `Learned ${skills}` : "No mutations yet",
    ];
  }
  return [
    `${count(view.handSizes[player.id] ?? 0, "card")} in hand`,
    player.keycards > 0 ? "Carries a keycard" : "No keycard yet",
    player.visited.length > 0 ? `Searched ${player.visited.toSorted((a, b) => a - b).join(", ")}` : "Searched no house",
    ...(player.cures > 0 ? [`Cured ${count(player.cures, "friend")}`] : []),
  ];
}

export function PlayerCard({ player, view, onClose }: { player: Player; view: GameView; onClose: () => void }) {
  return (
    <section
      aria-label={player.name}
      className="animate-rise bg-night/95 shadow-ink flex w-72 gap-3 rounded-lg border-2 border-black p-3"
    >
      <Portrait player={player} className="size-16 shrink-0" />
      <div className="min-w-0 grow leading-tight">
        <h2 className="truncate text-2xl leading-tight font-bold">{player.name}</h2>
        <p className="text-bone/75">
          {describeLook(player.role, player.look).title}
          {player.bot && ", bot"}
        </p>
        <ul className="mt-1.5 grid gap-0.5">
          {facts(player, view).map((fact) => (
            <li key={fact}>{fact}</li>
          ))}
        </ul>
      </div>
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="hover:bg-slate -mt-2 -mr-2 grid size-11 shrink-0 place-items-center rounded-md"
      >
        <Icon name="close" className="size-5" />
      </button>
    </section>
  );
}
