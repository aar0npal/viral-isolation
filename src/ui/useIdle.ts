import { useEffect, useState } from "react";

/** Becomes true once the page has settled, for work that must not get in the way of a first tap. */
export function useIdle(): boolean {
  const [idle, setIdle] = useState(false);
  useEffect(() => {
    const rest = () => setIdle(true);
    // Safari has no idle callback yet.
    if (!("requestIdleCallback" in window)) {
      const timer = setTimeout(rest, 400);
      return () => clearTimeout(timer);
    }
    const request = requestIdleCallback(rest, { timeout: 2000 });
    return () => cancelIdleCallback(request);
  }, []);
  return idle;
}
