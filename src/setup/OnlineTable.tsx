import type { ReactNode } from "react";
import { useEffect, useState, useSyncExternalStore } from "react";
import type { GameView } from "../engine";
import { GameScreen } from "../hud/GameScreen";
import { useSnapshot } from "../hud/useSession";
import { archive } from "../session/archive";
import type { OnlineSession } from "../session/online";
import { remember } from "../session/record";
import type { SavedGame } from "../session/setup";
import { Icon } from "../ui/Icon";
import { Loading } from "../ui/Loading";
import { Lobby } from "./Lobby";

interface OnlineTableProps {
  session: OnlineSession;
  onLeave: () => void;
  /** What to do next when the room has closed. */
  wayOut: ReactNode;
  /** How to call others to a table without a server. Null for guests, who cannot. */
  onInvite?: (() => void) | null;
}

/** A table with people on other screens: first the lobby, then the game. */
export function OnlineTable({ session, onLeave, wayOut, onInvite }: OnlineTableProps) {
  const { view } = useSnapshot(session);
  const [replay, setReplay] = useState<string>();
  useEffect(() => {
    let over = false;
    return session.subscribe(() => {
      const { view: latest } = session.getSnapshot();
      const ended = latest?.phase.kind === "over";
      // Every later message repeats the end, and coming back to a finished room shows it again.
      if (ended && !over && session.sawTheGame) {
        remember(latest);
        setReplay(file(session.game, latest));
      }
      over = ended;
    });
  }, [session]);
  const { lobby, me, closed } = useSyncExternalStore(session.subscribeLobby, session.getLobby);

  if (closed) return <Closed reason={closed}>{wayOut}</Closed>;
  if (view) {
    const again = lobby?.host === me ? () => session.rematch() : null;
    return (
      <GameScreen
        session={session}
        look={lobby?.village}
        replay={replay}
        onInvite={onInvite}
        onAgain={again}
        onLeave={onLeave}
      />
    );
  }
  if (!lobby || !me) return <Loading label={`Looking for room ${session.code}`} />;
  return <Lobby session={session} lobby={lobby} me={me} onInvite={onInvite} onLeave={onLeave} />;
}

/** Keeps an online game with the others, told from this player's side, and returns where to watch it. */
function file(game: SavedGame | null, { viewer, round, phase }: GameView) {
  if (!game || phase.kind !== "over") return undefined;
  const seats = game.seats.map((seat) => ({ ...seat, bot: seat.id !== viewer }));
  const { at } = archive({ ...game, seats }, game.moves, { winner: phase.winner, rounds: round });
  return `/replay/${at}`;
}

const Closed = ({ reason, children }: { reason: string; children: ReactNode }) => (
  <main className="grid min-h-dvh place-items-center p-5 text-center">
    <div className="grid justify-items-center gap-5">
      <Icon name="door" className="text-fog size-20" />
      <h1 className="text-4xl font-bold">{reason}</h1>
      {children}
    </div>
  </main>
);
