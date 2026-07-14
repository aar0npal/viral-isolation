import { useEffect } from "react";

const GAME = "Viral Isolation";

/** Names the browser tab, for people with many open and for screen readers. */
export function useTitle(title: string | null) {
  useEffect(() => {
    document.title = title ? `${title} · ${GAME}` : GAME;
    return () => {
      document.title = GAME;
    };
  }, [title]);
}
