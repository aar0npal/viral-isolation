import { useThree } from "@react-three/fiber";
import type { RefObject } from "react";
import { useEffect, useEffectEvent, useRef } from "react";

/** A pinch is never quite straight, so a twist only counts after this many radians. */
const TWIST_FROM = 0.14;

interface Handlers {
  onDown: () => void;
  /** The last finger or button let go. */
  onUp: () => void;
  /** Two fingers turned by this many radians, clockwise on the screen. */
  onTwist: (angle: number) => void;
}

/** Follows every finger on the board. True while at least one is down. */
export function useFingers(handlers: Handlers): RefObject<boolean> {
  const board = useThree((state) => (state.events.connected as HTMLElement | undefined) ?? state.gl.domElement);
  const held = useRef(false);
  const onDown = useEffectEvent(handlers.onDown);
  const onUp = useEffectEvent(handlers.onUp);
  const onTwist = useEffectEvent(handlers.onTwist);

  useEffect(() => {
    const fingers = new Map<number, { x: number; y: number }>();
    const angle = () => {
      const [a, b] = [...fingers.values()];
      return a && b ? Math.atan2(b.y - a.y, b.x - a.x) : 0;
    };
    let before = 0;
    let turned = 0;
    const down = ({ pointerId, clientX: x, clientY: y }: PointerEvent) => {
      if (fingers.size === 0) onDown();
      fingers.set(pointerId, { x, y });
      held.current = true;
      before = angle();
      turned = 0;
    };
    const move = ({ pointerId, clientX: x, clientY: y }: PointerEvent) => {
      if (!fingers.has(pointerId)) return;
      fingers.set(pointerId, { x, y });
      if (fingers.size !== 2) return;
      const now = angle();
      // The short way round, across the jump from half a turn to minus half a turn.
      const step = Math.atan2(Math.sin(now - before), Math.cos(now - before));
      before = now;
      turned += step;
      if (Math.abs(turned) > TWIST_FROM) onTwist(step);
    };
    const up = ({ pointerId }: PointerEvent) => {
      if (!fingers.delete(pointerId) || fingers.size > 0) return;
      held.current = false;
      onUp();
    };
    const stop = new AbortController();
    const { signal } = stop;
    board.addEventListener("pointerdown", down, { signal });
    window.addEventListener("pointermove", move, { signal });
    window.addEventListener("pointerup", up, { signal });
    window.addEventListener("pointercancel", up, { signal });
    return () => stop.abort();
  }, [board]);
  return held;
}
