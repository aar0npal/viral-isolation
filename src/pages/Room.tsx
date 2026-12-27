import { useEffect, useState, useSyncExternalStore } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router";
import type { GameView } from "../engine";
import { GameScreen } from "../hud/GameScreen";
import { useSnapshot } from "../hud/useSession";
import { archive } from "../session/archive";
import { remember } from "../session/record";
import { OnlineSession } from "../session/online";
import type { SavedGame } from "../session/setup";
import { NAME_LENGTH, ROOM_CODE } from "../session/protocol";
import { Lobby } from "../setup/Lobby";
import { Button, buttonClass } from "../ui/Button";
import { Icon } from "../ui/Icon";
import { Loading } from "../ui/Loading";
import { PageHeader } from "../ui/PageHeader";
import { rememberName, savedName } from "../ui/playerName";
import { TextField } from "../ui/TextField";

export default function Room() {
  const code = useParams().code?.toUpperCase() ?? "";
  const [name, setName] = useState(savedName);
  if (!ROOM_CODE.test(code)) return <Navigate to="/online" replace />;
  if (!name) return <Introduce code={code} onName={setName} />;
  return <Connection key={code} code={code} name={name} />;
}

/** For friends who follow an invitation and have never played here. */
function Introduce({ code, onName }: { code: string; onName: (name: string) => void }) {
  const [name, setName] = useState("");
  return (
    <main className="mx-auto grid max-w-lg content-start gap-6 px-4 py-6">
      <PageHeader title={`Room ${code}`} />
      <form
        className="grid gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          rememberName(name.trim());
          onName(name.trim());
        }}
      >
        <TextField
          label="What should your friends call you?"
          className="text-2xl"
          value={name}
          maxLength={NAME_LENGTH}
          autoComplete="nickname"
          onChange={(event) => setName(event.target.value)}
        />
        <Button type="submit" variant="primary" className="min-h-14 text-2xl" disabled={name.trim() === ""}>
          <Icon name="door" />
          Go in
        </Button>
      </form>
    </main>
  );
}

function Connection({ code, name }: { code: string; name: string }) {
  const navigate = useNavigate();
  const [session] = useState(() => new OnlineSession(code, name));
  useEffect(() => {
    session.open();
    return () => session.close();
  }, [session]);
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
  const leave = () => {
    session.leave();
    void navigate("/");
  };

  if (closed) return <Closed reason={closed} />;
  if (view) {
    const again = lobby?.host === me ? () => session.rematch() : null;
    return <GameScreen session={session} look={lobby?.village} replay={replay} onAgain={again} onLeave={leave} />;
  }
  if (!lobby || !me) return <Loading label={`Looking for room ${code}`} />;
  return <Lobby session={session} lobby={lobby} me={me} onLeave={leave} />;
}

/** Keeps an online game with the others, told from this player's side, and returns where to watch it. */
function file(game: SavedGame | null, { viewer, round, phase }: GameView) {
  if (!game || phase.kind !== "over") return undefined;
  const seats = game.seats.map((seat) => ({ ...seat, bot: seat.id !== viewer }));
  const { at } = archive({ ...game, seats }, game.moves, { winner: phase.winner, rounds: round });
  return `/replay/${at}`;
}

const Closed = ({ reason }: { reason: string }) => (
  <main className="grid min-h-dvh place-items-center p-5 text-center">
    <div className="grid justify-items-center gap-5">
      <Icon name="door" className="text-fog size-20" />
      <h1 className="text-4xl font-bold">{reason}</h1>
      <Link to="/online" className={buttonClass("primary", "min-h-14 text-2xl")}>
        Find another room
      </Link>
    </div>
  </main>
);
