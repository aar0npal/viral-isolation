import { useCallback, useEffect, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router";
import { RuleError } from "../engine";
import { GameScreen } from "../hud/GameScreen";
import { ReplayBar } from "../hud/ReplayBar";
import { findArchived } from "../session/archive";
import { dayOf } from "../session/daily";
import { ReplaySession } from "../session/replay";
import type { SavedGame } from "../session/setup";
import { findChapter } from "../session/story";

function open(game: SavedGame) {
  try {
    return new ReplaySession(game);
  } catch (error) {
    // Played under older rules, or a link somebody changed by hand.
    if (!(error instanceof RuleError)) throw error;
    return null;
  }
}

interface ReplayScreenProps {
  game: SavedGame;
  /** When it was played, if known. */
  day?: string;
  leaveTo: string;
}

export function ReplayScreen({ game, day, leaveTo }: ReplayScreenProps) {
  const navigate = useNavigate();
  const [replay] = useState(() => open(game));
  const [paths, setPaths] = useState(false);
  const start = useCallback(() => replay?.open(), [replay]);
  useEffect(() => () => replay?.close(), [replay]);

  const storyDay = findChapter(game.chapter)?.day;

  if (!replay) return <Navigate to={leaveTo} replace />;
  return (
    <GameScreen
      session={replay}
      onReady={start}
      onAgain={null}
      onLeave={() => void navigate(leaveTo)}
      controls={<ReplayBar replay={replay} paths={paths} onPaths={setPaths} />}
      day={storyDay ?? day}
      look={storyDay ? "date" : undefined}
      paths={paths ? replay.paths : undefined}
    />
  );
}

export default function Replay() {
  const { id } = useParams();
  const [game] = useState(() => findArchived(Number(id)));
  return game ? (
    <ReplayScreen game={game} day={dayOf(new Date(game.at))} leaveTo="/games" />
  ) : (
    <Navigate to="/games" replace />
  );
}
