import { useEffect, useState } from "react";
import { sfx } from "../audio/audio";
import { Button } from "../ui/Button";
import { Icon } from "../ui/Icon";
import { buzz } from "../ui/settings";

const SECONDS = 60;

/** A sand timer for slow thinkers. Give it a new `key` each turn to turn it over. */
export function TurnTimer() {
  /** When the time is up, in milliseconds, or null while it is not running. */
  const [end, setEnd] = useState<number | null>(null);
  const [left, setLeft] = useState(SECONDS);
  useEffect(() => {
    if (end === null) return;
    const timer = setInterval(() => {
      const seconds = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setLeft(seconds);
      if (seconds > 0) return;
      setEnd(null);
      sfx.play("alarm");
      buzz([200, 100, 200]);
    }, 250);
    return () => clearInterval(timer);
  }, [end]);

  const start = () => {
    setLeft(SECONDS);
    setEnd(Date.now() + SECONDS * 1000);
  };
  return (
    <div className="flex items-center gap-3">
      <Button onClick={end === null ? start : () => setEnd(null)}>
        <Icon name={end === null ? "play" : "pause"} />
        {end === null ? "One minute" : "Stop"}
      </Button>
      <span role="timer" className={`w-12 text-3xl font-bold tabular-nums ${left <= 10 ? "text-[#ff8a86]" : ""}`}>
        {left}
      </span>
      <span className="bg-ink h-3 grow overflow-hidden rounded-full border-2 border-black" aria-hidden>
        <span
          className={`block h-full origin-left transition-transform duration-300 ease-linear ${left <= 10 ? "bg-blood" : "bg-gate"}`}
          style={{ transform: `scaleX(${left / SECONDS})` }}
        />
      </span>
    </div>
  );
}
