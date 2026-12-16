import { useEffect } from "react";
import type { Session } from "../session/session";
import { callBack, clearNotes } from "../ui/notify";

/** Tells a player who left for another tab that the table waits for them. */
export function useCallBack(session: Session) {
  useEffect(() => {
    let before = session.getSnapshot().acting;
    const stop = session.subscribe(() => {
      const { acting, view } = session.getSnapshot();
      if (acting && !before && view)
        void (view.phase.kind === "defend"
          ? callBack("The Viral attacks you", "Block the bite, or take it.")
          : callBack("It is your turn", `Round ${view.round} waits for you.`));
      before = acting;
    });
    const onReturn = () => void (!document.hidden && clearNotes());
    document.addEventListener("visibilitychange", onReturn);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", onReturn);
    };
  }, [session]);
}
