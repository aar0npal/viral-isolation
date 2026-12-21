import { lazy, Suspense, useState } from "react";
import type { GameView } from "../engine";
import { survivors, viral } from "../engine";
import { HATS } from "../scene/hats";
import { MEDALS, medalsFor } from "../session/medals";
import type { Setup } from "../session/setup";
import { points, standing } from "../session/rank";
import type { GameRecord } from "../session/record";
import { loadRecord, outcome, streak } from "../session/record";
import { Link } from "react-router";
import { Button, buttonClass } from "../ui/Button";
import { Confetti } from "../ui/Confetti";
import { Icon } from "../ui/Icon";
import { Medal } from "../ui/Medal";
import { RankBar } from "../ui/RankBar";
import { getSettings } from "../ui/settings";
import { ShareResult } from "../ui/ShareResult";
import { ShareChallenge } from "../ui/ShareChallenge";
import { Portrait } from "../ui/Portrait";
import { savePicture } from "../ui/savePicture";
import { drawPoster } from "./poster";
import { awards } from "./awards";
import { ChapterResult } from "./ChapterResult";
import { Timeline } from "./Timeline";

const CharacterStage = lazy(() => import("../scene/CharacterStage"));

const names = new Intl.ListFormat("en");

const count = (n: number, noun: string) => `${n} ${noun}${n === 1 ? "" : "s"}`;
const rank = (record: GameRecord) => standing(points(record, getSettings().secrets.length));

const row = "animate-slide flex items-center gap-3 rounded-md border-2 border-black p-2 pr-4";

interface ResultsProps {
  view: GameView;
  replay?: string;
  /** How the game was set up, so a friend can try the same one. */
  setup?: Setup;
  onAgain: (() => void) | null;
  /** Who wants another game. */
  again: readonly string[];
  /** Asks the host for another game, for people who cannot start one. */
  onAsk?: (() => void) | undefined;
  onLeave: () => void;
}

export function Results({ view, replay, setup, onAgain, again, onAsk, onLeave }: ResultsProps) {
  const [record] = useState(loadRecord);
  if (view.phase.kind !== "over") return null;
  const hunter = viral(view);
  const viralWon = view.phase.winner === "viral";
  const won = outcome(view);
  const me = view.viewer === null ? null : view.players[view.viewer];
  const medals = medalsFor(view);
  const isFirst = (id: string) => medals.includes(id) && record.filter((game) => game.medals.includes(id)).length === 1;
  const hats = HATS.filter((hat) => hat.medal && isFirst(hat.medal));
  const wins = record.filter((game) => game.won).length;
  const star = viralWon
    ? hunter
    : (survivors(view)
        .filter((s) => s.escaped)
        .toSorted((a) => (a.id === view.viewer ? -1 : 1))[0] ?? hunter);

  return (
    <section
      aria-label="Results"
      className="animate-fade bg-night absolute inset-0 z-20 overflow-y-auto lg:grid lg:grid-cols-2 short:grid short:grid-cols-2"
    >
      <div
        className={`relative h-[38dvh] lg:sticky lg:top-0 lg:h-dvh short:sticky short:top-0 short:h-dvh ${viralWon ? "bg-[#1d2a1b]" : "bg-[#1c2230]"}`}
      >
        <Suspense fallback={null}>
          <CharacterStage role={star.role} look={star.look} hat={star.hat} />
        </Suspense>
        {won && <Confetti />}
        <h1
          className={`animate-stamp font-title pointer-events-none absolute inset-x-0 bottom-2 text-center text-5xl drop-shadow-[0_4px_0_#000] sm:text-7xl lg:bottom-10 short:text-4xl ${viralWon ? "text-virus" : "text-gate"}`}
        >
          {viralWon ? "The Viral wins" : "They got out"}
        </h1>
      </div>
      <div className="mx-auto grid w-full max-w-xl content-center gap-4 p-4">
        <p className="text-center text-xl">
          {won === null ? "Game over" : won ? "You won" : "You lost"} after {count(view.round, "round")}.
          {won !== null && record.length > 1 && (
            <span className="text-bone/75 block text-lg">
              {wins} of your last {record.length} games won
              {streak(record) > 1 && `, ${streak(record)} in a row`}
            </span>
          )}
        </p>
        {won !== null && <RankBar standing={rank(record)} before={rank(record.slice(0, -1))} />}
        {setup?.chapter && <ChapterResult id={setup.chapter} />}
        {medals.length > 0 && (
          <ul aria-label="Medals" className="grid gap-2">
            {MEDALS.filter((medal) => medals.includes(medal.id)).map((medal, i) => (
              <li key={medal.id} className="animate-stamp" style={{ animationDelay: `${500 + i * 220}ms` }}>
                <Medal medal={medal} earned />
              </li>
            ))}
          </ul>
        )}
        {hats.length > 0 && (
          <p
            className="animate-rise bg-event rounded-md border-2 border-black px-4 py-2 text-center text-xl font-semibold text-white"
            style={{ animationDelay: `${500 + medals.length * 220}ms` }}
          >
            New in your wardrobe: {hats.map((hat) => hat.name.toLowerCase()).join(", ")}
          </p>
        )}
        <ul className="grid gap-2">
          {survivors(view).map((s, i) => (
            <li key={s.id} className={`bg-slate ${row}`} style={{ animationDelay: `${200 + i * 80}ms` }}>
              <Portrait player={s} className="size-13" />
              <div className="grow">
                <p className="text-xl font-bold">{s.name}</p>
                <p className="text-bone/75 text-base leading-tight">
                  {count(s.visited.length, "house")}, {count(s.cures, "cure")}, {count(s.cleanRounds, "healthy round")}
                </p>
              </div>
              <p className={`text-xl font-bold ${s.escaped ? "text-gate" : "text-virus"}`}>
                {s.escaped ? "Escaped" : s.dead ? "Killed" : "Infected"}
              </p>
            </li>
          ))}
          <li className={`bg-moss ${row}`} style={{ animationDelay: "560ms" }}>
            <Portrait player={hunter} className="size-13" />
            <div>
              <p className="text-xl font-bold">{hunter.name}</p>
              <p className="text-bone/75 text-base leading-tight">
                {count(hunter.infections, "infection")}, {count(hunter.kills, "kill")},{" "}
                {count(hunter.skills.length, "skill")}
              </p>
            </div>
          </li>
        </ul>
        <Awards view={view} />
        <Timeline view={view} />
        <Button
          onClick={async () => {
            const poster = await drawPoster(view);
            if (poster) await savePicture(poster, "viral-isolation-result.png");
          }}
        >
          <Icon name="camera" />
          Save the poster
        </Button>
        {won !== null && record.length > 0 && <ShareResult game={record.at(-1)!} />}
        {replay && (
          <Link to={replay} className={buttonClass()}>
            <Icon name="film" />
            Watch the replay
          </Link>
        )}
        {setup && me && won !== null && (
          <ShareChallenge challenge={{ ...setup, from: me.name, won, rounds: view.round }} />
        )}
        <div className="bg-night sticky bottom-0 z-10 -mx-4 mt-1 -mb-4 grid gap-2 border-t-2 border-black p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <output className="text-center text-xl font-semibold empty:hidden">
            {again.length > 0 &&
              `${names.format(again.map((id) => (id === view.viewer ? "You" : view.players[id]!.name)))} ${again.length === 1 && again[0] !== view.viewer ? "wants" : "want"} to play again`}
          </output>
          <div className="flex gap-3">
            {onAgain && (
              <Button variant="primary" className="min-h-14 grow text-2xl" onClick={onAgain}>
                Play again
              </Button>
            )}
            {onAsk && (
              <Button
                variant="primary"
                className="min-h-14 grow text-2xl"
                disabled={view.viewer !== null && again.includes(view.viewer)}
                onClick={onAsk}
              >
                Ask for another
              </Button>
            )}
            <Button className="min-h-14 grow" onClick={onLeave}>
              Main menu
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}

function Awards({ view }: { view: GameView }) {
  const won = awards(view);
  if (won.length === 0) return null;
  return (
    <ul aria-label="Awards" className="grid grid-cols-2 gap-2">
      {won.map(({ title, icon, who, reason }, i) => (
        <li
          key={title}
          className="animate-stamp bg-ink flex items-center gap-2.5 rounded-md border-2 border-black p-2"
          style={{ animationDelay: `${700 + i * 120}ms` }}
        >
          <span className="bg-gate grid size-9 shrink-0 place-items-center rounded-full border-2 border-black text-black">
            <Icon name={icon} className="size-5" />
          </span>
          <span className="min-w-0 leading-tight">
            <strong className="block truncate text-lg leading-tight">{title}</strong>
            <span className="block truncate">{view.players[who]!.name}</span>
            <span className="text-bone/75 block text-base leading-tight">{reason}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
