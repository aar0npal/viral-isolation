import { useEffect, useRef } from "react";
import { useLocation } from "react-router";

/** A new page starts at its top, and the keyboard and screen readers start there too. */
export function useArrival() {
  const { pathname } = useLocation();
  const last = useRef(pathname);
  useEffect(() => {
    if (last.current === pathname) return;
    last.current = pathname;
    scrollTo(0, 0);
    const heading = document.querySelector<HTMLElement>("h1");
    if (!heading || document.activeElement !== document.body) return;
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }, [pathname]);
}
