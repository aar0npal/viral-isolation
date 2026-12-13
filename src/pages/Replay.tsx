import { useCallback, useEffect, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router";
import { RuleError } from "../engine";
import { GameScreen } from "../hud/GameScreen";
import { ReplayBar } from "../hud/ReplayBar";
import { findArchived } from "../session/archive";
import { ReplaySession } from "../session/replay";
import type { SavedGame } from "../session/setup";

function open(game: SavedGame) {
  try {
    return new ReplaySession(game);
  } catch (error) {
    // Played under older rules, or a link somebody changed by hand.
    if (!(error instanceof RuleError)) throw error;
    return null;
  }
}

export function ReplayScreen({ game, leaveTo }: { game: SavedGame; leaveTo: string }) {
  const navigate = useNavigate();
  const [replay] = useState(() => open(game));
  const [paths, setPaths] = useState(false);
  const start = useCallback(() => replay?.open(), [replay]);
  useEffect(() => () => replay?.close(), [replay]);

  if (!replay) return <Navigate to={leaveTo} replace />;
  return (
    <GameScreen
      session={replay}
      onReady={start}
      onAgain={null}
      onLeave={() => void navigate(leaveTo)}
      controls={<ReplayBar replay={replay} paths={paths} onPaths={setPaths} />}
      paths={paths ? replay.paths : undefined}
    />
  );
}

export default function Replay() {
  const { id } = useParams();
  const [game] = useState(() => findArchived(Number(id)));
  return game ? <ReplayScreen game={game} leaveTo="/games" /> : <Navigate to="/games" replace />;
}
