import { useHotkeyRecorder } from "@tanstack/react-hotkeys";
import { useState } from "react";
import { Button } from "../ui/Button";
import { Dialog } from "../ui/Dialog";
import type { ShortcutName } from "../ui/keymap";
import { keyFor, keyLabel, mayBind, rebind, SHORTCUT_NAMES, SHORTCUTS } from "../ui/keymap";
import { changeSettings, useSettings } from "../ui/settings";

const cap =
  "shadow-ink grid min-h-9 min-w-10 place-items-center rounded-md border-2 border-black px-2 text-lg leading-none font-semibold";

/** Every key, and the way to change it. */
export function Shortcuts({ onClose }: { onClose: () => void }) {
  const { keys } = useSettings();
  const [asking, setAsking] = useState<ShortcutName | null>(null);
  const [refused, setRefused] = useState(false);
  const recorder = useHotkeyRecorder({
    recordBy: "key",
    validate: (key) => {
      setRefused(!mayBind(key));
      return mayBind(key);
    },
    onRecord: (key) => {
      if (asking) changeSettings({ keys: { ...rebind(asking, key, keys) } });
      setAsking(null);
    },
    onCancel: () => setAsking(null),
  });
  const ask = (name: ShortcutName) => {
    setRefused(false);
    setAsking(name);
    recorder.startRecording();
  };
  const close = () => {
    recorder.stopRecording();
    onClose();
  };

  return (
    <Dialog title="Keys" onClose={close}>
      <p className="text-bone/75 mb-3" aria-live="polite">
        {refused
          ? "That key has another job. Try a letter."
          : asking
            ? `Press the new key for “${SHORTCUTS[asking].name}”, or Escape.`
            : "Pick a key to change it. While you walk, every node in reach shows its key."}
      </p>
      <ul className="grid gap-1.5">
        {SHORTCUT_NAMES.map((name) => {
          const { also } = SHORTCUTS[name];
          return (
            <li key={name} className="flex items-center gap-1.5">
              <span className="grow text-xl">{SHORTCUTS[name].name}</span>
              {also && <kbd className={`${cap} bg-night text-bone/75 font-sans`}>{keyLabel(also)}</kbd>}
              <button
                type="button"
                onClick={() => ask(name)}
                aria-label={`Change the key for ${SHORTCUTS[name].name}, now ${keyFor(name, keys)}`}
                className={`${cap} ${asking === name ? "bg-gate animate-pulse text-black" : keys[name] ? "bg-spawn" : "bg-slate hover:bg-[#3a3648]"}`}
              >
                {asking === name ? "…" : keyLabel(keyFor(name, keys))}
              </button>
            </li>
          );
        })}
        <li className="flex items-center gap-1.5">
          <span className="grow text-xl">Play that card</span>
          {["1", "2", "3"].map((key) => (
            <kbd key={key} className={`${cap} bg-night text-bone/75 font-sans`}>
              {key}
            </kbd>
          ))}
        </li>
      </ul>
      {Object.keys(keys).length > 0 && (
        <Button className="mt-4 w-full" onClick={() => changeSettings({ keys: {} })}>
          Use the usual keys
        </Button>
      )}
      <p className="text-bone/75 mt-4">A game controller works too.</p>
    </Dialog>
  );
}
