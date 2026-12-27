import type { GameView, Player, PlayerId } from "../engine";
import { actors, currentPlayer, isActive, isSurvivor } from "../engine";
import type { IconName } from "../ui/Icon";
import type { Shout } from "../session/shouts";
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

/** Whose turn comes after this one. Nobody's, when only one is left. */
function upNext(view: GameView): PlayerId | undefined {
  if (view.phase.kind === "over") return undefined;
  const { order, turn } = view;
  return [...order.slice(turn + 1), ...order.slice(0, turn)].find((id) => isActive(view.players[id]!));
}

interface TurnBarProps {
  view: GameView;
  /** What somebody just called out. */
  shout: Shout | null;
  /** Players whose line dropped. */
  away: readonly PlayerId[];
  onFocus: (player: Player) => void;
}

export function TurnBar({ view, shout, away, onFocus }: TurnBarProps) {
  const acting = actors(view);
  const next = upNext(view);
  const current = currentPlayer(view).id;
  return (
    <ol className="flex gap-3 sm:gap-4" aria-label="Turn order">
      {view.order.map((id, i) => {
        const player = view.players[id]!;
        const lost = away.includes(id);
        const note = lost ? { text: "Lost the line", tone: "text-gate" } : status(player);
        const mark = lost ? { icon: "offline" as const, tone: "bg-gate text-black" } : sign(player);
        const isActing = acting.includes(id);
        return (
          <li key={id} className="relative max-sm:max-w-13 max-sm:min-w-0 max-sm:flex-1">
            {shout?.who === id && (
              <output
                key={shout.id}
                className="animate-balloon bg-bone text-ink shadow-ink pointer-events-none absolute top-full left-0 z-10 mt-2 rounded-lg rounded-tl-none border-2 border-black px-3 py-1 text-xl font-bold whitespace-nowrap"
              >
                {shout.text}
              </output>
            )}
            {i > 0 && (
              <Icon
                name="chevron"
                className={`absolute top-1/2 -left-3.5 z-10 size-4 -translate-y-1/2 rounded-full bg-black p-px sm:-left-4.5 sm:size-5 ${view.order[i - 1] === current ? "text-gate" : "text-bone"}`}
              />
            )}
            {id === next && (
              <span className="bg-gate animate-stamp pointer-events-none absolute -top-1.5 left-1/2 z-10 -translate-x-1/2 rounded-full border-2 border-black px-1.5 text-xs leading-none font-bold text-black">
                Next
              </span>
            )}
            <button
              type="button"
              onClick={() => onFocus(player)}
              disabled={!isActive(player)}
              aria-current={isActing ? "step" : undefined}
              className={`shadow-ink relative flex h-full items-center gap-x-2 rounded-md border-2 p-1 text-left max-sm:w-full max-sm:max-w-13 max-sm:flex-col transition-colors sm:pr-3 ${isActing ? "border-gate bg-slate" : "bg-night border-black"} ${isActive(player) ? "" : "opacity-60"}`}
            >
              <Portrait
                player={player}
                className={`size-10 max-sm:size-auto max-sm:w-full max-sm:max-w-10 transition-opacity sm:size-11 ${lost ? "opacity-40" : ""}`}
              />
              {mark && (
                <span
                  className={`absolute top-6 -right-1.5 grid size-6 place-items-center rounded-full border-2 border-black sm:hidden ${mark.tone}`}
                >
                  <Icon name={mark.icon} className="size-3.5" />
                </span>
              )}
              <span className="leading-tight max-sm:w-full max-sm:text-center max-sm:text-xs">
                <span className="block max-w-28 truncate font-semibold">
                  {player.name}
                  {id === view.viewer && <span className="text-fog max-sm:sr-only"> (you)</span>}
                </span>
                <span className="flex items-center gap-1.5 text-base max-sm:sr-only">
                  {note && <span className={note.tone}>{note.text}</span>}
                  {!lost && isSurvivor(player) && isActive(player) && (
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
