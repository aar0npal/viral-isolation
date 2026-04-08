import { useState } from "react";
import { Link } from "react-router";
import type { ArchivedGame } from "../session/archive";
import { loadArchive } from "../session/archive";
import { buttonClass } from "../ui/Button";
import { Icon } from "../ui/Icon";
import { PageHeader } from "../ui/PageHeader";
import { portraitSrc } from "../ui/Portrait";

const when = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

export default function Games() {
  const [games] = useState(loadArchive);
  return (
    <main className="animate-page mx-auto grid max-w-3xl gap-5 px-4 py-6">
      <PageHeader title="Your games" />
      {games.length === 0 ? (
        <div className="grid justify-items-start gap-4">
          <p className="max-w-prose text-xl">Finished games are kept here, so you can watch them again.</p>
          <Link to="/new" className={buttonClass("primary")}>
            <Icon name="play" />
            Play a game
          </Link>
        </div>
      ) : (
        <ul className="grid gap-3">
          {games.map((game, i) => (
            <li key={game.at} className="animate-slide" style={{ animationDelay: `${i * 50}ms` }}>
              <GameRow game={game} />
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}

function GameRow({ game }: { game: ArchivedGame }) {
  const viralWon = game.winner === "viral";
  return (
    <Link
      to={`/replay/${game.at}`}
      className={`shadow-ink flex items-center gap-3 rounded-md border-2 border-black p-3 transition-transform active:translate-y-0.5 ${viralWon ? "bg-moss" : "bg-slate"}`}
    >
      <span className="grow">
        <span className={`block text-2xl leading-tight font-bold ${viralWon ? "text-virus" : "text-gate"}`}>
          {viralWon ? "The Viral won" : "They got out"}
        </span>
        <span className="text-bone/75 block">
          {game.rounds} {game.rounds === 1 ? "round" : "rounds"}, {when.format(game.at)}
        </span>
        <span className="mt-1 flex -space-x-2">
          {game.seats.map((seat) => (
            <img key={seat.id} src={portraitSrc(seat.role, seat.look)} alt={seat.name} className="size-10" />
          ))}
        </span>
      </span>
      <Icon name="play" className="size-8" />
      <span className="sr-only">Watch the replay</span>
    </Link>
  );
}
