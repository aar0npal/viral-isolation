import type { ReactNode } from "react";
import { useEffect, useEffectEvent, useState } from "react";
import { useNavigate } from "react-router";
import { MAPS } from "../board/board";
import { describeLook } from "../session/characters";
import { dailyResult, dailySetup, dailyStreak, dateOf, dayOf, minutesLeft, monthOf } from "../session/daily";
import { loadStats } from "../session/dailyStats";
import type { DailyStats } from "../session/protocol";
import type { GameRecord } from "../session/record";
import { loadRecord } from "../session/record";
import { brag, sentence } from "../session/summary";
import { Button } from "../ui/Button";
import { DailyChart } from "../ui/DailyChart";
import { Icon } from "../ui/Icon";
import { PageHeader } from "../ui/PageHeader";
import { portraitSrc } from "../ui/Portrait";
import { share } from "../ui/share";

const longDay = new Intl.DateTimeFormat(undefined, { weekday: "long", day: "numeric", month: "long" });
const shortDay = new Intl.DateTimeFormat(undefined, { weekday: "short" });
const monthName = new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" });

export default function Daily() {
  const navigate = useNavigate();
  const [today, setToday] = useState(() => dayOf(new Date()));
  const [record] = useState(loadRecord);
  const [copied, setCopied] = useState(false);
  const setup = dailySetup(today);
  const map = MAPS[setup.rules?.map ?? "village"];
  const me = setup.seats.find((seat) => !seat.bot)!;
  const others = setup.seats.filter((seat) => seat !== me);
  const result = dailyResult(record, today);
  const days = dailyStreak(record, today);
  const [stats, setStats] = useState<DailyStats | null>(null);
  const played = result !== null;
  useEffect(() => {
    // Knowing how others did would give the day away, so first play.
    if (!played) return;
    const request = new AbortController();
    void loadStats(today, request.signal).then(setStats);
    return () => request.abort();
  }, [today, played]);

  return (
    <main className="mx-auto grid max-w-3xl content-start gap-6 px-4 py-6">
      <PageHeader title="Daily game" />
      <section className="bg-night shadow-ink grid gap-5 overflow-hidden rounded-lg border-2 border-black p-5 sm:grid-cols-[auto_1fr] sm:p-7">
        <div className="relative isolate -mx-5 -mt-5 grid h-28 content-end border-b-2 border-black px-5 py-2 sm:col-span-2 sm:-mx-7 sm:-mt-7 sm:h-36 sm:px-7">
          <img src={`/maps/${map.id}.webp`} alt="" className="absolute inset-0 -z-20 size-full object-cover" />
          <span className="absolute inset-0 -z-10 bg-linear-to-t from-black/85 to-transparent to-75%" />
          <p className="font-title text-3xl leading-none">{map.name}</p>
        </div>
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
              : "Everyone gets the same map, cards and dice today. Only your first try counts."}
          </p>
          {result?.squares && (
            <p aria-hidden className="text-2xl leading-none tracking-widest">
              {result.squares}
            </p>
          )}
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
                  const title = `Viral Isolation, ${longDay.format(dateOf(today))}`;
                  setCopied(await share(brag(result, title), `${location.origin}/daily`));
                }}
              >
                <Icon name="share" />
                {copied ? "Copied" : "Share"}
              </Button>
            )}
          </div>
          {result && <NextGame onDawn={() => setToday(dayOf(new Date()))} />}
          <output className="sr-only">{copied && "The result is copied."}</output>
        </div>
      </section>

      {result && stats && stats.played > 0 && <DailyChart stats={stats} mine={result.won ? result.rounds : null} />}

      <Month today={today} record={record}>
        {days > 1 && <p className="mt-3 text-center text-xl font-semibold">{days} days in a row</p>}
      </Month>
    </main>
  );
}

/** Counts down to midnight, then opens the new day. */
function NextGame({ onDawn }: { onDawn: () => void }) {
  const [left, setLeft] = useState(() => minutesLeft(new Date()));
  const dawn = useEffectEvent(onDawn);
  useEffect(() => {
    let before = Infinity;
    const timer = setInterval(() => {
      const now = minutesLeft(new Date());
      if (now > before) dawn();
      before = now;
      setLeft(now);
    }, 5000);
    return () => clearInterval(timer);
  }, []);
  const [hours, minutes] = [Math.floor(left / 60), left % 60];
  return (
    <p className="text-bone/75 tabular-nums">
      The next game starts in {hours > 0 && `${hours} h `}
      {minutes} min.
    </p>
  );
}

interface MonthProps {
  today: string;
  record: GameRecord;
  children: ReactNode;
}

/** A calendar page with a stamp on every day you played. */
function Month({ today, record, children }: MonthProps) {
  const days = monthOf(today);
  const first = dateOf(days[0]!).getDay();
  return (
    <section
      aria-labelledby="month"
      className="bg-bone text-ink shadow-ink rounded-lg border-2 border-black p-4 sm:p-6"
    >
      <h2 id="month" className="font-title mb-3 text-3xl leading-none">
        {monthName.format(dateOf(today))}
      </h2>
      <div aria-hidden className="grid grid-cols-7 text-center font-semibold opacity-70">
        {[0, 1, 2, 3, 4, 5, 6].map((day) => (
          // 1 February 2026 was a Sunday.
          <span key={day}>{shortDay.format(new Date(2026, 1, 1 + day))}</span>
        ))}
      </div>
      <ol className="mt-1 grid grid-cols-7 gap-1">
        {days.map((day, i) => {
          const game = dailyResult(record, day);
          return (
            <li
              key={day}
              style={i === 0 ? { gridColumnStart: first + 1 } : undefined}
              aria-current={day === today ? "date" : undefined}
              className={`relative grid h-11 place-items-center rounded-md text-xl font-semibold tabular-nums sm:h-13 ${day === today ? "outline-3 -outline-offset-3 outline-black" : "bg-black/5"} ${day > today ? "opacity-65" : ""}`}
            >
              {i + 1}
              {game && (
                <span
                  className={`animate-stamp absolute inset-0 m-auto grid size-10 -rotate-12 place-items-center rounded-full border-3 ${game.won ? "border-[#2f7a1f] text-[#2f7a1f]" : "border-blood text-blood"} bg-bone/85`}
                >
                  <Icon name={game.won ? "check" : "close"} />
                  <span className="sr-only">{game.won ? "won" : "lost"}</span>
                </span>
              )}
            </li>
          );
        })}
      </ol>
      {children}
    </section>
  );
}
