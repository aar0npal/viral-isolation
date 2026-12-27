import { lazy, Suspense, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { setTheme } from "../audio/theme";
import type { Seat } from "../engine";
import { SettingsForm } from "../hud/SettingsForm";
import { loadCast, newGame } from "../session/cast";
import { dailyResult, dayOf } from "../session/daily";
import { heldRoom, loadTables } from "../session/rooms";
import { loadRecord } from "../session/record";
import { loadGame } from "../session/save";
import { buttonClass } from "../ui/Button";
import { Dialog } from "../ui/Dialog";
import type { IconName } from "../ui/Icon";
import { Icon } from "../ui/Icon";
import { portraitSrc } from "../ui/Portrait";
import { useIdle } from "../ui/useIdle";

const Diorama = lazy(() => import("../scene/Diorama"));

interface MenuLink {
  to: string;
  icon: IconName;
  label: string;
}

const LINKS: MenuLink[] = [
  { to: "/story", icon: "moon", label: "Story" },
  { to: "/daily", icon: "calendar", label: "Daily game" },
  { to: "/games", icon: "film", label: "Your games" },
  { to: "/companion", icon: "board", label: "I have the board" },
  { to: "/rules", icon: "book", label: "How to play" },
];

const row = "animate-slide min-h-14 w-full justify-start px-5 text-2xl short:min-h-12 short:text-xl";
/** Two to a line, so the whole menu fits a phone without scrolling. */
const tile =
  "animate-slide min-h-13 w-full justify-start px-3 whitespace-nowrap max-sm:gap-2 max-sm:px-2.5 max-sm:text-lg short:min-h-11 short:text-lg";

export default function Home() {
  const [lit, setLit] = useState(false);
  const settled = useIdle();
  const [settings, setSettings] = useState(false);
  const [dailyWaits] = useState(() => !dailyResult(loadRecord(), dayOf(new Date())));
  const [saved] = useState(loadGame);
  const [cast] = useState(loadCast);
  const [room] = useState(heldRoom);
  const [tables, setTables] = useState(0);
  const navigate = useNavigate();
  const known = saved ?? cast;
  useEffect(() => {
    setTheme(true);
    return () => setTheme(false);
  }, []);
  useEffect(() => {
    // The menu comes first. This can wait until it stands.
    if (!settled) return;
    const page = new AbortController();
    void loadTables(page.signal).then((open) => setTables(open?.length ?? 0));
    return () => page.abort();
  }, [settled]);
  const rows = known ? 2 : 1;

  return (
    <main className="relative isolate flex min-h-dvh overflow-hidden">
      <img
        src="/board-small.webp"
        alt=""
        className="absolute inset-0 -z-20 size-full scale-125 object-cover object-[50%_35%] opacity-40"
      />
      <div
        aria-hidden
        className={`absolute inset-0 -z-10 transition-opacity duration-1000 ${lit ? "opacity-100" : "opacity-0"}`}
      >
        <Suspense fallback={null}>{settled && <Diorama onReady={() => setLit(true)} />}</Suspense>
      </div>
      <div className="from-ink via-ink/75 pointer-events-none absolute inset-0 -z-10 bg-linear-to-t to-transparent to-75% landscape:bg-linear-to-r" />

      <div className="flex w-full max-w-6xl flex-col justify-end gap-7 px-5 pt-16 pb-[max(2rem,env(safe-area-inset-bottom))] sm:px-10 landscape:justify-center landscape:py-6 short:flex-row short:items-center short:gap-10">
        <div className="short:flex-1">
          <h1 className="animate-stamp font-title origin-left text-6xl leading-[0.95] text-white drop-shadow-[0_4px_0_#000] sm:text-8xl short:text-5xl">
            Viral Isolation
          </h1>
          <p className="animate-fade mt-3 max-w-md text-2xl short:text-lg">
            Up to four survivors look for a keycard and the way out. One Viral hunts them.
          </p>
          <Link to="/changes" className="animate-fade inline-flex min-h-11 items-center underline underline-offset-4">
            What changed since the box
          </Link>
        </div>
        <nav aria-label="Main menu" className="w-full max-w-sm short:flex-1">
          <ul className="grid grid-cols-2 gap-2.5">
            {known && (
              <li className="col-span-2">
                <button
                  type="button"
                  className={buttonClass("primary", row)}
                  style={{ animationDelay: "140ms" }}
                  onClick={() => void navigate("/play", { state: saved ? null : newGame(known) })}
                >
                  <Icon name="play" />
                  {saved ? "Continue" : "Quick game"}
                  {saved && <span className="text-lg font-medium">Round {saved.round}</span>}
                  <Faces seats={known.seats} />
                </button>
              </li>
            )}
            <li className={known ? "" : "col-span-2"}>
              <Link
                to="/new"
                className={buttonClass(known ? "ghost" : "primary", known ? tile : row)}
                style={{ animationDelay: `${140 + rows * 60 - 60}ms` }}
              >
                <Icon name={known ? "plus" : "play"} />
                {known ? "New game" : "Play"}
              </Link>
            </li>
            <li className={known ? "" : "col-span-2"}>
              <Link
                to={room ? `/room/${room}` : "/online"}
                className={buttonClass("ghost", known ? tile : row)}
                style={{ animationDelay: `${140 + rows * 60}ms` }}
              >
                <Icon name="people" />
                {room ? `Back to ${room}` : "Play together"}
                {!room && tables > 0 && (
                  <span className="bg-gate animate-stamp ml-auto grid h-7 min-w-7 place-items-center rounded-full border-2 border-black px-1.5 text-lg leading-none font-bold text-black">
                    {tables}
                    <span className="sr-only"> open {tables === 1 ? "table" : "tables"}</span>
                  </span>
                )}
              </Link>
            </li>
            {LINKS.map(({ to, icon, label }, i) => (
              <li key={to}>
                <Link
                  to={to}
                  className={buttonClass("ghost", tile)}
                  style={{ animationDelay: `${200 + (rows + i) * 60}ms` }}
                >
                  <Icon name={icon} />
                  {label}
                  {to === "/daily" && dailyWaits && (
                    <span className="bg-gate ml-auto size-3 rounded-full border-2 border-black">
                      <span className="sr-only">, not played today</span>
                    </span>
                  )}
                </Link>
              </li>
            ))}
            <li>
              <button
                type="button"
                onClick={() => setSettings(true)}
                className={buttonClass("ghost", tile)}
                style={{ animationDelay: `${200 + (rows + LINKS.length) * 60}ms` }}
              >
                <Icon name="sound" />
                Settings
              </button>
            </li>
          </ul>
        </nav>
      </div>

      {settings && (
        <Dialog title="Settings" onClose={() => setSettings(false)}>
          <SettingsForm />
        </Dialog>
      )}
    </main>
  );
}

/** Who sits at the table, people first. */
function Faces({ seats }: { seats: readonly Seat[] }) {
  return (
    <span className="ml-auto flex -space-x-3">
      {seats
        .toSorted((a, b) => Number(a.bot) - Number(b.bot))
        .map((seat) => (
          <img key={seat.id} src={portraitSrc(seat.role, seat.look)} alt="" className="size-10 max-sm:size-8" />
        ))}
    </span>
  );
}
