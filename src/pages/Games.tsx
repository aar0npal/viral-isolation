import { useState } from "react";
import { Link } from "react-router";
import type { ArchivedGame } from "../session/archive";
import { loadArchive, toggleKept } from "../session/archive";
import { diceRolled } from "../session/dice";
import { footfall } from "../session/footfall";
import { SECRETS } from "../scene/hidden";
import { MEDALS } from "../session/medals";
import type { Tally } from "../session/record";
import { loadRecord, tally } from "../session/record";
import { points, standing } from "../session/rank";
import { Backup } from "../ui/Backup";
import { Button, buttonClass } from "../ui/Button";
import { DiceChart } from "../ui/DiceChart";
import { Form } from "../ui/Form";
import { HeatMap } from "../ui/HeatMap";
import { Icon } from "../ui/Icon";
import { Medal } from "../ui/Medal";
import { PageHeader } from "../ui/PageHeader";
import { portraitSrc } from "../ui/Portrait";
import { getSettings } from "../ui/settings";
import { RankBar } from "../ui/RankBar";
import { ShareReplay } from "../ui/ShareReplay";

const when = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

/** Bars that still have room to breathe on a phone. */
const SHOWN = 30;

export default function Games() {
  const [games, setGames] = useState(loadArchive);
  const [record] = useState(loadRecord);
  // The list only changes its pins, so the walks stay as they were.
  const [visits] = useState(() => footfall(games));
  const [dice] = useState(() => diceRolled(games));
  const { secrets } = getSettings();
  const timesEarned = (id: string) => record.filter((game) => game.medals.includes(id)).length;
  return (
    <main className="mx-auto grid max-w-3xl gap-5 px-4 py-6">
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
            <li
              key={game.at}
              className="animate-slide flex gap-2 max-sm:flex-col"
              style={{ animationDelay: `${i * 50}ms` }}
            >
              <GameRow game={game} />
              <div className="flex gap-2">
                <Button
                  aria-label="Keep this game"
                  aria-pressed={game.kept}
                  className={`px-3 ${game.kept ? "text-gate" : "text-bone/60"}`}
                  onClick={() => setGames(toggleKept(game.at))}
                >
                  <Icon name="pin" className={`size-6 ${game.kept ? "fill-current" : ""}`} />
                </Button>
                <ShareReplay game={game} className="grow" />
              </div>
            </li>
          ))}
        </ul>
      )}
      <section className="grid gap-3">
        <h2 className="text-3xl font-bold">Record</h2>
        <RankBar standing={standing(points(record, secrets.length))} />
        <div className="grid gap-3 sm:grid-cols-2">
          <Score title="As a survivor" score={tally(record, "survivor")} className="bg-slate" />
          <Score title="As the Viral" score={tally(record, "viral")} className="bg-moss" />
        </div>
        {record.length > 1 && <Form games={record.slice(-SHOWN)} />}
        {dice.some(Boolean) && <DiceChart faces={dice} />}
      </section>
      {visits.size > 0 && (
        <section className="grid gap-3">
          <h2 className="text-3xl font-bold">Where you walk</h2>
          <HeatMap visits={visits} />
        </section>
      )}
      <section className="grid gap-4">
        <h2 className="text-3xl font-bold">Medals</h2>
        <ul className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
          {MEDALS.map((medal) => (
            <li key={medal.id}>
              <Medal medal={medal} earned={timesEarned(medal.id) > 0} count={timesEarned(medal.id)} />
            </li>
          ))}
        </ul>
      </section>
      <section className="grid gap-3">
        <h2 className="text-3xl font-bold">
          Secrets{" "}
          <span className="text-bone/75 text-2xl tabular-nums">
            {secrets.length} of {SECRETS.length}
          </span>
        </h2>
        <p className="text-bone/75 max-w-prose text-lg">
          Tap around the village while you play. Whoever finds them all wears a duck.
        </p>
        <ul className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          {SECRETS.map(({ id, name, hint }) => (
            <li key={id} className="flex items-start gap-3">
              <span
                aria-hidden
                className={`grid size-10 shrink-0 place-items-center rounded-full border-2 border-black text-xl font-bold ${secrets.includes(id) ? "bg-event text-white" : "bg-ink text-fog"}`}
              >
                {secrets.includes(id) ? <Icon name="check" className="size-6" /> : "?"}
              </span>
              <span>
                <strong className="block text-xl leading-tight">{secrets.includes(id) ? name : "Not found yet"}</strong>
                <span className="text-bone/75 block leading-tight">{hint}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>
      <section className="grid gap-3">
        <h2 className="text-3xl font-bold">Backup</h2>
        <Backup />
      </section>
    </main>
  );
}

function Score({ title, score, className }: { title: string; score: Tally; className: string }) {
  return (
    <div className={`rounded-md border-2 border-black p-4 ${className}`}>
      <h3 className="text-bone/75 text-xl">{title}</h3>
      <p className="text-4xl leading-tight font-bold tabular-nums">
        {score.won}
        <span className="text-bone/75 text-2xl"> of {score.played} won</span>
      </p>
      <p className="text-bone/75">{score.fastest ? `Fastest win: ${score.fastest} rounds` : "No wins yet"}</p>
    </div>
  );
}

function GameRow({ game }: { game: ArchivedGame }) {
  const viralWon = game.winner === "viral";
  return (
    <Link
      to={`/replay/${game.at}`}
      className={`shadow-ink flex grow items-center gap-3 rounded-md border-2 border-black p-3 transition-transform active:translate-y-0.5 ${viralWon ? "bg-moss" : "bg-slate"}`}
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
