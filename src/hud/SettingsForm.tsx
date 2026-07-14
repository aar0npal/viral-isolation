import { useVolume } from "../audio/audio";
import { Button } from "../ui/Button";
import { Check } from "../ui/Check";
import { Icon } from "../ui/Icon";
import { useInstall } from "../ui/install";
import { Segmented } from "../ui/Segmented";
import { Dice } from "../ui/Dice";
import { buzz, changeSettings, DICE, useSettings } from "../ui/settings";

const toggleFullscreen = () =>
  document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();

export function SettingsForm() {
  const [volume, setVolume] = useVolume();
  const { speed, vibrate, captions, autoRoll, nameTags, textSize, dice, graphics, lessMotion, seenHints } =
    useSettings();
  const install = useInstall();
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
      <Check label="Mute everything" value={volume.muted} onChange={(on) => setVolume({ muted: on })} />
      <Check label="Write sounds as captions" value={captions} onChange={(on) => changeSettings({ captions: on })} />
      <Check
        label="Roll for me when I have nothing to play"
        value={autoRoll}
        onChange={(on) => changeSettings({ autoRoll: on })}
      />
      <Check label="Show names on the board" value={nameTags} onChange={(on) => changeSettings({ nameTags: on })} />
      <Check label="Less motion" value={lessMotion} onChange={(on) => changeSettings({ lessMotion: on })} />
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
      <Segmented
        label="Bot speed"
        value={speed}
        options={[
          { value: "calm", label: "Slow bots" },
          { value: "normal", label: "Normal" },
          { value: "fast", label: "Fast" },
        ]}
        onChange={(value) => changeSettings({ speed: value })}
      />
      <Segmented
        label="Graphics"
        value={graphics}
        options={[
          { value: "full", label: "Full graphics" },
          { value: "simple", label: "Save battery" },
        ]}
        onChange={(value) => changeSettings({ graphics: value })}
      />
      <Segmented
        label="Text size"
        value={textSize}
        options={[
          { value: "normal", label: "Text" },
          { value: "large", label: "Large" },
          { value: "largest", label: "Largest" },
        ]}
        onChange={(value) => changeSettings({ textSize: value })}
      />
      <Segmented
        label="Dice"
        value={dice}
        options={Object.entries(DICE).map(([value, { name }]) => ({ value: value as keyof typeof DICE, label: name }))}
        onChange={(value) => changeSettings({ dice: value })}
      />
      <div className="flex justify-center">
        <Dice id={Object.keys(DICE).indexOf(dice)} dice={[6, 5, 3]} />
      </div>
      {seenHints.length > 0 && <Button onClick={() => changeSettings({ seenHints: [] })}>Show the hints again</Button>}
      {install && (
        <Button onClick={() => void install()}>
          <Icon name="download" />
          Install the game
        </Button>
      )}
      {document.fullscreenEnabled && (
        <Button onClick={() => void toggleFullscreen()}>
          <Icon name="expand" />
          Full screen
        </Button>
      )}
    </div>
  );
}
