import { useSyncExternalStore } from "react";
import type { ReplaySession } from "../session/replay";
import { Button } from "../ui/Button";
import { Icon } from "../ui/Icon";
import { useShortcut } from "../ui/useShortcut";

const SPEEDS = [1, 2, 4];

interface ReplayBarProps {
  replay: ReplaySession;
  paths: boolean;
  onPaths: (on: boolean) => void;
}

/** Play, pause and jump around in a finished game. */
export function ReplayBar({ replay, paths, onPaths }: ReplayBarProps) {
  const position = useSyncExternalStore(replay.subscribe, () => replay.position);
  const playing = useSyncExternalStore(replay.subscribe, () => replay.playing);
  const speed = useSyncExternalStore(replay.subscribe, () => replay.speed);
  const round = useSyncExternalStore(replay.subscribe, () => replay.getSnapshot().view!.round);
  const toggle = () => (playing ? replay.close() : replay.open());
  const back = () => replay.skipTurn(-1);
  const ahead = () => replay.skipTurn(1);
  const highlight = () => replay.skipToHighlight();
  useShortcut("H", highlight);
  useShortcut("Space", toggle);
  useShortcut("ArrowLeft", back);
  useShortcut("ArrowRight", ahead);

  return (
    <div className="flex w-full flex-wrap items-center gap-x-3 gap-y-1">
      <input
        type="range"
        aria-label="Moment in the game"
        aria-valuetext={`Round ${round}`}
        min={0}
        max={replay.length}
        value={position}
        onChange={(event) => replay.seek(Number(event.target.value))}
        list="highlights"
        className="accent-blood h-11 w-full cursor-pointer sm:order-1 sm:w-auto sm:grow"
      />
      <datalist id="highlights">
        {replay.highlights.map((at) => (
          <option key={at} value={at} />
        ))}
      </datalist>
      <div className="flex gap-2">
        <Button className="px-3" aria-label="Previous turn" disabled={position === 0} onClick={back}>
          <Icon name="previous" />
        </Button>
        <Button variant="primary" className="w-16" aria-label={playing ? "Pause" : "Play"} onClick={toggle}>
          <Icon name={playing ? "pause" : "play"} />
        </Button>
        <Button className="px-3" aria-label="Next turn" disabled={position === replay.length} onClick={ahead}>
          <Icon name="next" />
        </Button>
        <Button
          className="px-3"
          aria-label="Next bite, block or escape"
          disabled={position === replay.length}
          onClick={highlight}
        >
          <Icon name="bolt" />
        </Button>
        <Button
          className="px-3"
          aria-label="Show where everybody walked"
          aria-pressed={paths}
          variant={paths ? "primary" : "ghost"}
          onClick={() => onPaths(!paths)}
        >
          <Icon name="route" />
        </Button>
      </div>
      <Button
        className="ml-auto min-w-16 tabular-nums sm:order-2"
        aria-label={`Speed ${speed} times`}
        onClick={() => replay.setSpeed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]!)}
      >
        {speed}×
      </Button>
    </div>
  );
}
