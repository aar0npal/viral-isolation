import { useCallback, useEffect, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router";
import { RuleError } from "../engine";
import { GameScreen } from "../hud/GameScreen";
import { ReplayBar } from "../hud/ReplayBar";
import { findArchived } from "../session/archive";
import { ReplaySession } from "../session/replay";

function open(id: string | undefined) {
  const game = findArchived(Number(id));
  if (!game) return null;
  try {
    return new ReplaySession(game);
  } catch (error) {
    if (!(error instanceof RuleError)) throw error;
    return null;
  }
}

export default function Replay() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [replay] = useState(() => open(id));
  const start = useCallback(() => replay?.open(), [replay]);
  useEffect(() => () => replay?.close(), [replay]);

  if (!replay) return <Navigate to="/games" replace />;
  return (
    <GameScreen
      session={replay}
      onReady={start}
      onAgain={null}
      onLeave={() => void navigate("/games")}
      controls={<ReplayBar replay={replay} />}
    />
  );
}
