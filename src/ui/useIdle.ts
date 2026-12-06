import { useEffect, useState } from "react";

/** Long enough for a page to come in without a stutter. */
const ENTRANCE_MS = 700;

/** Becomes true once the page has come in and settled, for work that must not get in the way of a first tap. */
export function useIdle(): boolean {
  const [idle, setIdle] = useState(false);
  useEffect(() => {
    let request = 0;
    const rest = () => setIdle(true);
    const timer = setTimeout(() => {
      // Safari has no idle callback yet.
      if ("requestIdleCallback" in window) request = requestIdleCallback(rest, { timeout: 2000 });
      else rest();
    }, ENTRANCE_MS);
    return () => {
      clearTimeout(timer);
      if (request) cancelIdleCallback(request);
    };
  }, []);
  return idle;
}
