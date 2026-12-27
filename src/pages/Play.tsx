import { useCallback, useEffect, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router";
import { RuleError } from "../engine";
import { GameScreen } from "../hud/GameScreen";
import { LocalSession } from "../session/local";
import type { Setup } from "../session/setup";
import { PACE, useSettings } from "../ui/settings";
import { dailyResult } from "../session/daily";
import { countGame } from "../session/dailyStats";
import { loadRecord, remember } from "../session/record";
import { archive } from "../session/archive";
import { setupSchema } from "../session/setup";
import { findChapter } from "../session/story";
import { forgetGame, loadGame, saveGame } from "../session/save";

/** Picks the game up where it stopped, or starts it over if the rules have changed since. */
function resume(setup: Setup) {
  const saved = loadGame();
  const moves = saved?.seed === setup.seed ? saved.moves : [];
  try {
    return new LocalSession({ ...setup, moves });
  } catch (error) {
    if (!(error instanceof RuleError)) throw error;
    return new LocalSession(setup);
  }
}

function LocalGame({ setup }: { setup: Setup }) {
  const navigate = useNavigate();
  const [session] = useState(() => resume(setup));
  const [ready, setReady] = useState(false);
  const [replay, setReplay] = useState<string>();

  useEffect(
    () =>
      session.subscribe(() => {
        const { view } = session.getSnapshot();
        if (view?.phase.kind !== "over") return saveGame(setup, session.moves, view?.round ?? 1);
        // Only the first try of a day counts.
        if (setup.daily && !dailyResult(loadRecord(), setup.daily)) countGame(setup.daily, session.moves);
        remember(view, setup);
        const { winner } = view.phase;
        const { at } = archive(setup, session.moves, { winner, rounds: view.round });
        setReplay(`/replay/${at}`);
        forgetGame();
      }),
    [session, setup],
  );

  const { speed } = useSettings();
  useEffect(() => session.setPace(PACE[speed]), [session, speed]);

  // Bots think on timers, so they wait for the village and stop with the page.
  useEffect(() => {
    if (ready) session.open();
    return () => session.close();
  }, [session, ready]);

  const start = useCallback(() => setReady(true), []);
  const again = () => {
    // A chapter starts over just as it was. Any other rematch is a new village, so no longer the daily game.
    const next: Setup = setup.chapter
      ? { ...setup }
      : { ...setup, daily: undefined, seed: (setup.seed * 31 + 7) >>> 0 };
    void navigate("/play", { replace: true, state: next });
  };
  // The first try of a daily game counts, so that one cannot start over.
  const restart = () => {
    forgetGame();
    void navigate("/play", { replace: true, state: { ...setup } });
  };
  const day = findChapter(setup.chapter)?.day;
  return (
    <GameScreen
      session={session}
      setup={setup}
      day={day}
      look={day ? "date" : undefined}
      onReady={start}
      onAgain={again}
      onRestart={setup.daily ? null : restart}
      replay={replay}
      onLeave={() => void navigate("/")}
    />
  );
}

export default function Play() {
  const { state, key } = useLocation();
  const [saved] = useState(loadGame);
  const chosen = setupSchema.safeParse(state);
  const setup = chosen.success ? chosen.data : saved;
  if (!setup) return <Navigate to="/new" replace />;
  // Every visit is a new game, even in a village somebody has just left.
  return <LocalGame key={key} setup={setup} />;
}
