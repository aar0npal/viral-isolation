import { useState } from "react";
import { say, useVolume } from "../audio/audio";
import { Button } from "../ui/Button";
import { Check } from "../ui/Check";
import { Icon } from "../ui/Icon";
import { useInstall } from "../ui/install";
import { Segmented } from "../ui/Segmented";
import { Dice } from "../ui/Dice";
import { allowNotes, canNotify } from "../ui/notify";
import { allowShaking, canShake } from "../ui/shake";
import { buzz, changeSettings, DICE, useSettings } from "../ui/settings";

const toggleFullscreen = () =>
  document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();

const TABS = { sound: "Sound", play: "Play", look: "Look" };

export function SettingsForm() {
  const [volume, setVolume] = useVolume();
  const {
    speed,
    vibrate,
    notify,
    captions,
    narrate,
    shake,
    autoRoll,
    nameTags,
    textSize,
    dice,
    graphics,
    village,
    lessMotion,
    leftHanded,
    contrast,
    light,
    seenHints,
  } = useSettings();
  const install = useInstall();
  const [tab, setTab] = useState<keyof typeof TABS>("sound");
  return (
    <div className="grid min-h-96 content-start gap-3">
      <Segmented
        label="Settings for"
        value={tab}
        options={Object.entries(TABS).map(([value, label]) => ({ value: value as keyof typeof TABS, label }))}
        onChange={setTab}
      />
      {tab === "sound" && (
        <>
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
          <Check label="Mute everything" value={volume.muted} onChange={(on) => setVolume({ muted: on })} />
          <Check
            label="Write sounds as captions"
            value={captions}
            onChange={(on) => changeSettings({ captions: on })}
          />
          {"speechSynthesis" in globalThis && (
            <Check
              label="Read events aloud"
              value={narrate}
              onChange={(on) => {
                changeSettings({ narrate: on });
                if (on) say("I will tell you what happens.");
              }}
            />
          )}
          {"vibrate" in navigator && (
            <Check
              label="Vibrate on my turn and when I am bitten"
              value={vibrate}
              onChange={(on) => {
                changeSettings({ vibrate: on });
                buzz(40);
              }}
            />
          )}
        </>
      )}
      {tab === "play" && (
        <>
          <Segmented
            label="Speed of the bots"
            titled
            value={speed}
            options={[
              { value: "calm", label: "Slow" },
              { value: "normal", label: "Normal" },
              { value: "fast", label: "Fast" },
            ]}
            onChange={(value) => changeSettings({ speed: value })}
          />
          <Check
            label="Roll for me when I have nothing to play"
            value={autoRoll}
            onChange={(on) => changeSettings({ autoRoll: on })}
          />
          {canNotify && (
            <Check
              label="Send me a note when it is my turn and I am in another tab"
              value={notify}
              onChange={async (on) => changeSettings({ notify: on && (await allowNotes()) })}
            />
          )}
          {canShake && (
            <Check
              label="Shake the phone to roll"
              value={shake}
              onChange={async (on) => changeSettings({ shake: on && (await allowShaking()) })}
            />
          )}
          <Check label="Show names on the board" value={nameTags} onChange={(on) => changeSettings({ nameTags: on })} />
          <Check
            label="Play with my left hand"
            value={leftHanded}
            onChange={(on) => changeSettings({ leftHanded: on })}
          />
          {seenHints.length > 0 && (
            <Button onClick={() => changeSettings({ seenHints: [] })}>Show the hints again</Button>
          )}
          {install && (
            <Button onClick={() => void install()}>
              <Icon name="download" />
              Install the game
            </Button>
          )}
        </>
      )}
      {tab === "look" && (
        <>
          <Segmented
            label="Graphics"
            titled
            value={graphics}
            options={[
              { value: "full", label: "Full" },
              { value: "simple", label: "Save battery" },
            ]}
            onChange={(value) => changeSettings({ graphics: value })}
          />
          <Segmented
            label="Village"
            titled
            value={village}
            options={[
              { value: "date", label: "By date" },
              { value: "plain", label: "Plain" },
              { value: "winter", label: "Snow" },
              { value: "pumpkins", label: "Pumpkins" },
            ]}
            onChange={(value) => changeSettings({ village: value })}
          />
          <label className="grid grid-cols-[6rem_1fr] items-center gap-3">
            Brightness
            <input
              type="range"
              min={0.6}
              max={1.8}
              step={0.1}
              value={light}
              onChange={(event) => changeSettings({ light: Number(event.target.value) })}
              className="accent-blood h-11"
            />
          </label>
          <Segmented
            label="Text size"
            titled
            value={textSize}
            options={[
              { value: "normal", label: "Normal" },
              { value: "large", label: "Large" },
              { value: "largest", label: "Largest" },
            ]}
            onChange={(value) => changeSettings({ textSize: value })}
          />
          <Segmented
            label="Dice"
            titled
            value={dice}
            options={Object.entries(DICE).map(([value, { name }]) => ({
              value: value as keyof typeof DICE,
              label: name,
            }))}
            onChange={(value) => changeSettings({ dice: value })}
          />
          <div className="flex justify-center">
            <Dice id={Object.keys(DICE).indexOf(dice)} dice={[6, 5, 3]} />
          </div>
          <Check label="High contrast" value={contrast} onChange={(on) => changeSettings({ contrast: on })} />
          <Check label="Less motion" value={lessMotion} onChange={(on) => changeSettings({ lessMotion: on })} />
          {document.fullscreenEnabled && (
            <Button onClick={() => void toggleFullscreen()}>
              <Icon name="expand" />
              Full screen
            </Button>
          )}
        </>
      )}
    </div>
  );
}
