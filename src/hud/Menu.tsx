import { lazy, Suspense, useState } from "react";
import { useVolume } from "../audio/audio";
import { Button } from "../ui/Button";
import { Dialog } from "../ui/Dialog";
import { Icon } from "../ui/Icon";
import { useShortcut } from "../ui/useShortcut";
import { SettingsForm } from "./SettingsForm";
import { Shortcuts } from "./Shortcuts";

const RuleBook = lazy(() => import("../ui/RuleBook").then((module) => ({ default: module.RuleBook })));

interface MenuProps {
  code?: string | undefined;
  onPhoto: () => void;
  onLeave: () => void;
}

const row = "min-h-13 justify-start px-4";

export function Menu({ code, onPhoto, onLeave }: MenuProps) {
  const [open, setOpen] = useState<"menu" | "settings" | "keys" | "rules" | null>(null);
  const close = () => setOpen(null);
  const [volume, setVolume] = useVolume();
  useShortcut("mute", () => setVolume({ muted: !volume.muted }));
  useShortcut("keys", () => setOpen("keys"));
  return (
    <>
      <Button className="min-w-11 px-2.5 sm:px-4" aria-label="Menu" onClick={() => setOpen("menu")}>
        <Icon name="menu" />
      </Button>
      {open === "menu" && (
        <Dialog title={code ? `Room ${code}` : "Menu"} onClose={close}>
          <div className="grid gap-2">
            <Button variant="primary" className={row} onClick={close}>
              <Icon name="play" />
              Keep playing
            </Button>
            <Button className={row} onClick={() => setOpen("settings")}>
              <Icon name="sound" />
              Settings
            </Button>
            <Button
              className={row}
              onClick={() => {
                close();
                onPhoto();
              }}
            >
              <Icon name="camera" />
              Photo mode
            </Button>
            <Button className={`${row} pointer-coarse:hidden`} onClick={() => setOpen("keys")}>
              <Icon name="keyboard" />
              Keys
            </Button>
            <Button className={row} onClick={() => setOpen("rules")}>
              <Icon name="book" />
              Read the rules
            </Button>
            <Button variant="danger" className={row} onClick={onLeave}>
              <Icon name="back" />
              Leave game
            </Button>
          </div>
        </Dialog>
      )}
      {open === "keys" && <Shortcuts onClose={close} />}
      {open === "rules" && (
        <Dialog wide title="How to play" onClose={() => setOpen("menu")}>
          <Suspense fallback={null}>
            <RuleBook />
          </Suspense>
        </Dialog>
      )}
      {open === "settings" && (
        <Dialog title="Settings" onClose={() => setOpen("menu")}>
          <SettingsForm />
        </Dialog>
      )}
    </>
  );
}
