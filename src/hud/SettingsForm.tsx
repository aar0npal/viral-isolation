import { useVolume } from "../audio/audio";
import { Button } from "../ui/Button";
import { Icon } from "../ui/Icon";
import { useInstall } from "../ui/install";
import { Segmented } from "../ui/Segmented";
import { buzz, changeSettings, useSettings } from "../ui/settings";

const checkbox = "flex min-h-11 items-center gap-3";

const toggleFullscreen = () =>
  document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();

export function SettingsForm() {
  const [volume, setVolume] = useVolume();
  const { speed, vibrate, captions, textSize, seenHints } = useSettings();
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
      <label className={checkbox}>
        <input
          type="checkbox"
          checked={volume.muted}
          onChange={(event) => setVolume({ muted: event.target.checked })}
          className="accent-blood size-5"
        />
        Mute everything
      </label>
      <label className={checkbox}>
        <input
          type="checkbox"
          checked={captions}
          onChange={(event) => changeSettings({ captions: event.target.checked })}
          className="accent-blood size-5"
        />
        Write sounds as captions
      </label>
      {"vibrate" in navigator && (
        <label className={checkbox}>
          <input
            type="checkbox"
            checked={vibrate}
            onChange={(event) => {
              changeSettings({ vibrate: event.target.checked });
              buzz(40);
            }}
            className="accent-blood size-5"
          />
          Vibrate on my turn and when I am bitten
        </label>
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
        label="Text size"
        value={textSize}
        options={[
          { value: "normal", label: "Text" },
          { value: "large", label: "Large" },
          { value: "largest", label: "Largest" },
        ]}
        onChange={(value) => changeSettings({ textSize: value })}
      />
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
