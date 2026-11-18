import type { GameView, Player } from "../engine";
import { actors, isActive, isSurvivor } from "../engine";
import type { IconName } from "../ui/Icon";
import { Icon } from "../ui/Icon";
import { Portrait } from "../ui/Portrait";

function status(player: Player) {
  if (!isSurvivor(player)) return { text: `${player.points} pts`, tone: "text-virus" };
  if (player.escaped) return { text: "Escaped", tone: "text-gate" };
  if (player.dead) return { text: "Dead", tone: "text-blood" };
  if (player.infected) return { text: "Infected", tone: "text-virus" };
  return null;
}

/** What a phone shows on a portrait, where there is no room for words. */
function sign(player: Player): { icon: IconName; tone: string } | null {
  if (!isSurvivor(player)) return null;
  if (player.escaped) return { icon: "check", tone: "bg-gate text-black" };
  if (player.dead) return { icon: "skull", tone: "bg-blood text-white" };
  if (player.infected) return { icon: "dna", tone: "bg-virus text-black" };
  if (player.keycards > 0) return { icon: "card", tone: "bg-gate text-black" };
  return null;
}

export function TurnBar({ view, onFocus }: { view: GameView; onFocus: (player: Player) => void }) {
  const acting = actors(view);
  return (
    <ol className="flex gap-1.5" aria-label="Turn order">
      {view.order.map((id) => {
        const player = view.players[id]!;
        const note = status(player);
        const mark = sign(player);
        const isActing = acting.includes(id);
        return (
          <li key={id}>
            <button
              type="button"
              onClick={() => onFocus(player)}
              disabled={!isActive(player)}
              aria-current={isActing ? "step" : undefined}
              className={`shadow-ink relative flex h-full items-center gap-2 rounded-md border-2 p-1 text-left transition-colors sm:pr-3 ${isActing ? "border-gate bg-slate" : "bg-night border-black"} ${isActive(player) ? "" : "opacity-60"}`}
            >
              <Portrait player={player} className="size-10 sm:size-11" />
              {mark && (
                <span
                  className={`absolute -right-1.5 -bottom-1.5 grid size-6 place-items-center rounded-full border-2 border-black sm:hidden ${mark.tone}`}
                >
                  <Icon name={mark.icon} className="size-3.5" />
                </span>
              )}
              <span className="leading-tight max-sm:sr-only">
                <span className="block max-w-28 truncate font-semibold">
                  {player.name}
                  {id === view.viewer && <span className="text-fog"> (you)</span>}
                </span>
                <span className="flex items-center gap-1.5 text-base">
                  {note && <span className={note.tone}>{note.text}</span>}
                  {isSurvivor(player) && isActive(player) && (
                    <span className="text-bone/70 flex items-center gap-1 tabular-nums">
                      <Icon name="card" className="size-4" />
                      {view.handSizes[id]}
                      <span className="sr-only">cards</span>
                    </span>
                  )}
                  {isSurvivor(player) && player.keycards > 0 && <span className="text-gate font-bold">Key</span>}
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
