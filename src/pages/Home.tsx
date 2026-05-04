import { lazy, Suspense, useState } from "react";
import { Link } from "react-router";
import { SettingsForm } from "../hud/SettingsForm";
import { dailyResult, dayOf } from "../session/daily";
import { loadRecord } from "../session/record";
import { loadGame } from "../session/save";
import { buttonClass } from "../ui/Button";
import { Dialog } from "../ui/Dialog";
import type { IconName } from "../ui/Icon";
import { Icon } from "../ui/Icon";

const Diorama = lazy(() => import("../scene/Diorama"));

interface MenuLink {
  to: string;
  icon: IconName;
  label: string;
}

const LINKS: MenuLink[] = [
  { to: "/daily", icon: "calendar", label: "Daily game" },
  { to: "/games", icon: "film", label: "Your games" },
  { to: "/companion", icon: "board", label: "I have the board" },
  { to: "/rules", icon: "book", label: "How to play" },
];

const row = "animate-slide min-h-14 w-full justify-start px-5 text-2xl short:min-h-12 short:text-xl";
/** Two to a line, so the whole menu fits a phone without scrolling. */
const tile =
  "animate-slide min-h-13 w-full justify-start px-3 whitespace-nowrap max-sm:text-lg short:min-h-11 short:text-lg";

export default function Home() {
  const [lit, setLit] = useState(false);
  const [settings, setSettings] = useState(false);
  const [dailyWaits] = useState(() => !dailyResult(loadRecord(), dayOf(new Date())));
  const [canContinue] = useState(() => loadGame() !== null);
  const links: MenuLink[] = [
    ...(canContinue ? [{ to: "/play", icon: "play", label: "Continue" } as const] : []),
    { to: "/new", icon: canContinue ? "plus" : "play", label: canContinue ? "New game" : "Play" },
  ];

  return (
    <main className="relative isolate flex min-h-dvh overflow-hidden">
      <img
        src="/board.webp"
        alt=""
        className="absolute inset-0 -z-20 size-full scale-125 object-cover object-[50%_35%] opacity-40"
      />
      <div
        aria-hidden
        className={`absolute inset-0 -z-10 transition-opacity duration-1000 ${lit ? "opacity-100" : "opacity-0"}`}
      >
        <Suspense fallback={null}>
          <Diorama onReady={() => setLit(true)} />
        </Suspense>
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
        </div>
        <nav aria-label="Main menu" className="w-full max-w-sm short:flex-1">
          <ul className="grid grid-cols-2 gap-2.5">
            {links.map(({ to, icon, label }, i) => (
              <li key={to} className="col-span-2">
                <Link
                  to={to}
                  className={buttonClass(i === 0 ? "primary" : "ghost", row)}
                  style={{ animationDelay: `${140 + i * 60}ms` }}
                >
                  <Icon name={icon} />
                  {label}
                </Link>
              </li>
            ))}
            {LINKS.map(({ to, icon, label }, i) => (
              <li key={to}>
                <Link
                  to={to}
                  className={buttonClass("ghost", tile)}
                  style={{ animationDelay: `${140 + (links.length + i) * 60}ms` }}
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
            <li className="col-span-2">
              <button
                type="button"
                onClick={() => setSettings(true)}
                className={buttonClass("ghost", tile)}
                style={{ animationDelay: `${140 + (links.length + LINKS.length) * 60}ms` }}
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
