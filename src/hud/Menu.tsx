import { useState } from "react";
import { Link } from "react-router";
import { useVolume } from "../audio/audio";
import { Button, buttonClass } from "../ui/Button";
import { Dialog } from "../ui/Dialog";

export function SoundSettings() {
  const [volume, setVolume] = useVolume();
  return (
    <div className="grid gap-3">
      {(["music", "effects"] as const).map((channel) => (
        <label key={channel} className="grid grid-cols-[5rem_1fr] items-center gap-3 capitalize">
          {channel}
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={volume[channel]}
            onChange={(event) => setVolume({ [channel]: Number(event.target.value) })}
            className="accent-blood h-11"
          />
        </label>
      ))}
      <label className="flex min-h-11 items-center gap-3">
        <input
          type="checkbox"
          checked={volume.muted}
          onChange={(event) => setVolume({ muted: event.target.checked })}
          className="accent-blood size-5"
        />
        Mute everything
      </label>
    </div>
  );
}

export function Menu({ code, onLeave }: { code?: string | undefined; onLeave: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Menu</Button>
      {open && (
        <Dialog title={code ? `Room ${code}` : "Menu"} onClose={() => setOpen(false)}>
          <SoundSettings />
          <div className="mt-5 grid gap-2">
            <Link to="/rules" target="_blank" className={buttonClass()}>
              Read the rules
            </Link>
            <Button variant="danger" onClick={onLeave}>
              Leave game
            </Button>
          </div>
        </Dialog>
      )}
    </>
  );
}
