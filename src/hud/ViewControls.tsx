import type { RefObject } from "react";
import type { CameraMoves } from "../scene/CameraRig";
import { Button } from "../ui/Button";
import type { IconName } from "../ui/Icon";
import { Icon } from "../ui/Icon";
import type { ShortcutName } from "../ui/keymap";
import { keyFor, keyLabel, SHORTCUTS } from "../ui/keymap";
import { useSettings } from "../ui/settings";
import { useShortcuts } from "../ui/useShortcut";

const ZOOM = 0.78;

interface ViewControlsProps {
  camera: RefObject<CameraMoves | null>;
  onCentre: () => void;
  overview: boolean;
  onOverview: () => void;
}

/** Turns and zooms the board, for everybody without a mouse wheel or a second finger. */
export function ViewControls({ camera, onCentre, overview, onOverview }: ViewControlsProps) {
  const { keys } = useSettings();
  const controls = [
    { name: "turnLeft", icon: "turnLeft", run: () => camera.current?.turn(-0.5) },
    { name: "turnRight", icon: "turnRight", run: () => camera.current?.turn(0.5) },
    { name: "closer", icon: "plus", run: () => camera.current?.zoom(ZOOM) },
    { name: "further", icon: "minus", run: () => camera.current?.zoom(1 / ZOOM) },
    { name: "centre", icon: "target", run: onCentre },
  ] satisfies { name: ShortcutName; icon: IconName; run: () => void }[];
  useShortcuts(Object.fromEntries(controls.map(({ name, run }) => [name, run])));
  return (
    <section className="pointer-events-auto grid gap-1.5" aria-label="Camera">
      <Button
        className="hidden size-11 px-0! phone:inline-flex"
        variant={overview ? "primary" : "ghost"}
        aria-label="Show the whole board"
        aria-pressed={overview}
        onClick={onOverview}
      >
        <Icon name="board" className="size-5" />
      </Button>
      {controls.map(({ name, icon, run }) => (
        <Button
          key={name}
          // Two fingers turn and zoom better than buttons do.
          className={`size-11 px-0! ${name === "centre" ? "" : "pointer-coarse:hidden"}`}
          aria-label={SHORTCUTS[name].name}
          title={`${SHORTCUTS[name].name} (${keyLabel(keyFor(name, keys))})`}
          onClick={run}
        >
          <Icon name={icon} className="size-5" />
        </Button>
      ))}
    </section>
  );
}
