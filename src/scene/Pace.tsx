import { useThree } from "@react-three/fiber";
import { useEffect } from "react";

/** Draws at most `fps` times a second. Its canvas needs `frameloop="demand"`. */
export function Pace({ fps }: { fps: number }) {
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    let last = 0;
    let frame = 0;
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      // Screens never tick exactly on time, so a frame may come a little early.
      if (now - last < 1000 / fps - 4) return;
      last = now;
      invalidate();
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [fps, invalidate]);
  return null;
}

/** Half the frames cost half the battery, and still look smooth in a board game. */
export const CALM_FPS = 30;
