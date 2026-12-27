import { useEffect, useRef, useState } from "react";
import type { NodeId } from "../board/board";
import { rideTime } from "../board/board";
import { currentPlayer, legalSteps } from "../engine";
import type { Session } from "../session/session";

/** A little slower than one hop, so the piece never lags behind the rules. */
const STEP_MS = 310;

/** Walks a whole route one legal step at a time. Anything unexpected on the way ends the walk. */
export function useWalk(session: Session) {
  const [walking, setWalking] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const walk = ([next, ...rest]: readonly NodeId[]) => {
    const { view, acting } = session.getSnapshot();
    const may = next && view && acting === currentPlayer(view).id && legalSteps(view).some((link) => link.to === next);
    setWalking(Boolean(may && rest.length > 0));
    if (!may) return;
    const here = currentPlayer(view).pos;
    session.send({ type: "step", to: next });
    if (rest.length > 0) timer.current = setTimeout(() => walk(rest), Math.max(STEP_MS, rideTime(here, next) * 1000));
  };
  return { walking, walk };
}
