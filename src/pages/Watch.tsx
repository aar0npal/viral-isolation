import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router";
import { unpackGame } from "../session/link";
import type { SavedGame } from "../session/save";
import { buttonClass } from "../ui/Button";
import { Loading } from "../ui/Loading";
import { ReplayScreen } from "./Replay";

/** Plays a game that somebody sent. The whole game is in the part of the link after the #, which never reaches a server. */
export default function Watch() {
  const packed = useLocation().hash.slice(1);
  const [game, setGame] = useState<SavedGame | null | "loading">("loading");
  useEffect(() => {
    let current = true;
    void unpackGame(packed).then((found) => {
      if (current) setGame(found);
    });
    return () => {
      current = false;
    };
  }, [packed]);

  if (game === "loading") return <Loading label="Opening the replay" />;
  if (game) return <ReplayScreen key={packed} game={game} leaveTo="/" />;
  return (
    <main className="animate-page mx-auto grid min-h-dvh max-w-md content-center justify-items-start gap-4 px-5">
      <h1 className="font-title text-5xl leading-none text-white">This link is broken</h1>
      <p className="text-xl">Part of it may be missing. Ask your friend to copy the whole link again.</p>
      <Link to="/" className={buttonClass("primary")}>
        Main menu
      </Link>
    </main>
  );
}
