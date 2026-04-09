import { useState } from "react";
import { useNavigate } from "react-router";
import { describeLook } from "../scene/people";
import { dailyResult, dailySetup, dailyStreak, dateOf, dayOf, daysBefore } from "../session/daily";
import type { GameRecord } from "../session/record";
import { loadRecord } from "../session/record";
import { Button } from "../ui/Button";
import { Icon } from "../ui/Icon";
import { PageHeader } from "../ui/PageHeader";
import { portraitSrc } from "../ui/Portrait";
import { share } from "../ui/share";

const longDay = new Intl.DateTimeFormat(undefined, { weekday: "long", day: "numeric", month: "long" });
const shortDay = new Intl.DateTimeFormat(undefined, { weekday: "short" });
const WEEK = [6, 5, 4, 3, 2, 1, 0];

type Result = GameRecord[number];

function sentence({ role, won, rounds }: Result) {
  const turns = `${rounds} ${rounds === 1 ? "round" : "rounds"}`;
  if (role === "viral") return won ? `You overran the village in ${turns}.` : `They got away after ${turns}.`;
  return won ? `You escaped in ${turns}.` : `The Viral stopped you after ${turns}.`;
}

export default function Daily() {
  const navigate = useNavigate();
  const [today] = useState(() => dayOf(new Date()));
  const [record] = useState(loadRecord);
  const [copied, setCopied] = useState(false);
  const setup = dailySetup(today);
  const me = setup.seats.find((seat) => !seat.bot)!;
  const others = setup.seats.filter((seat) => seat !== me);
  const result = dailyResult(record, today);
  const days = dailyStreak(record, today);

  return (
    <main className="animate-page mx-auto grid max-w-3xl content-start gap-6 px-4 py-6">
      <PageHeader title="Daily game" />
      <section className="bg-night shadow-ink grid gap-5 rounded-lg border-2 border-black p-5 sm:grid-cols-[auto_1fr] sm:p-7">
        <img
          src={portraitSrc(me.role, me.look)}
          alt=""
          className="animate-stamp size-32 justify-self-center sm:size-44"
        />
        <div className="grid content-center gap-3">
          <p className="text-bone/75 text-xl">{longDay.format(dateOf(today))}</p>
          <h2 className="text-3xl leading-tight font-bold">
            {me.role === "viral"
              ? "Today you are the Viral"
              : `Today you are ${me.name}, ${describeLook(me.role, me.look).title}`}
          </h2>
          <p className="max-w-prose text-xl">
            {result
              ? sentence(result)
              : "Everyone gets the same village, cards and dice today. Only your first try counts."}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-bone/75">{me.role === "viral" ? "You hunt" : "You play with"}</span>
            {others.map((seat) => (
              <img
                key={seat.id}
                src={portraitSrc(seat.role, seat.look)}
                alt={seat.name}
                title={seat.name}
                className="size-11"
              />
            ))}
          </div>
          <div className="mt-1 flex flex-wrap gap-3">
            <Button
              variant={result ? "ghost" : "primary"}
              className="min-h-14 grow text-2xl sm:grow-0 sm:px-8"
              onClick={() => void navigate("/play", { state: setup })}
            >
              <Icon name="play" />
              {result ? "Play again" : "Play"}
            </Button>
            {result && (
              <Button
                variant="primary"
                className="min-h-14 grow text-2xl sm:grow-0 sm:px-8"
                onClick={async () => {
                  const text = `Viral Isolation, ${longDay.format(dateOf(today))}: ${sentence(result)}`;
                  setCopied(await share(text, `${location.origin}/daily`));
                }}
              >
                <Icon name="share" />
                {copied ? "Copied" : "Share"}
              </Button>
            )}
          </div>
          <p role="status" className="sr-only">
            {copied && "The result is copied."}
          </p>
        </div>
      </section>

      <section aria-label="This week">
        <ol className="grid grid-cols-7 gap-1.5 sm:gap-3">
          {WEEK.map((back) => {
            const day = daysBefore(today, back);
            const game = dailyResult(record, day);
            return (
              <li
                key={day}
                className={`grid justify-items-center gap-1 rounded-md border-2 py-2 ${back === 0 ? "border-gate" : "border-black"} ${game ? (game.won ? "bg-gate text-black" : "bg-blood text-white") : "bg-night"}`}
              >
                <span className="text-lg leading-none font-semibold">{shortDay.format(dateOf(day))}</span>
                {game ? (
                  <Icon name={game.won ? "check" : "close"} />
                ) : (
                  <span aria-hidden className="text-fog size-6 text-center leading-6">
                    –
                  </span>
                )}
                <span className="sr-only">{game ? (game.won ? "won" : "lost") : "not played"}</span>
              </li>
            );
          })}
        </ol>
        {days > 1 && <p className="mt-3 text-center text-xl font-semibold">{days} days in a row</p>}
      </section>
    </main>
  );
}
