import type { KeyboardEvent, ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import type { ButtonVariant } from "../ui/Button";
import { Button } from "../ui/Button";

const HOLD_MS = 650;

const isPressKey = (event: KeyboardEvent) => event.key === "Enter" || event.key === " ";

interface HoldButtonProps {
  children: ReactNode;
  onConfirm: () => void;
  disabled?: boolean;
  variant?: ButtonVariant;
}

/** Hold to confirm, with a finger, mouse, Enter or Space. Stops accidental taps from changing the game. */
export function HoldButton({ children, onConfirm, disabled, variant = "danger" }: HoldButtonProps) {
  const [holding, setHolding] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const start = () => {
    clearTimeout(timer.current);
    setHolding(true);
    timer.current = setTimeout(() => {
      setHolding(false);
      onConfirm();
    }, HOLD_MS);
  };
  const cancel = () => {
    clearTimeout(timer.current);
    setHolding(false);
  };

  return (
    <Button
      variant={variant}
      disabled={disabled}
      title="Press and hold"
      className="relative touch-manipulation overflow-hidden"
      onPointerDown={(event) => event.button === 0 && start()}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onContextMenu={(event) => event.preventDefault()}
      onKeyDown={(event) => {
        if (!isPressKey(event)) return;
        event.preventDefault();
        if (!event.repeat) start();
      }}
      onKeyUp={(event) => isPressKey(event) && cancel()}
      onBlur={cancel}
      // Screen readers send a bare click with no pointer or key events. They have their own confirmation gesture.
      onClick={(event) => event.detail === 0 && onConfirm()}
    >
      <span
        aria-hidden
        className="absolute inset-0 origin-left bg-blood ease-linear"
        style={{
          transform: `scaleX(${holding ? 1 : 0})`,
          transitionProperty: "transform",
          transitionDuration: `${holding ? HOLD_MS : 150}ms`,
        }}
      />
      <span className="relative">{children}</span>
    </Button>
  );
}
