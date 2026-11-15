import type { Mixer } from "./context";
import { whenUnlocked } from "./context";
import { getNoise } from "./synth";

/** What the player would hear if they stood where the camera looks. */
export interface Surroundings {
  /** 0 is far from the river, 1 is on its bank. */
  river: number;
}

let heard: Surroundings = { river: 0 };
let playing: { mixer: Mixer; river: GainNode; stop: () => void } | null = null;
let wanted = false;

/** Water is noise in two bands: the deep push of the stream, and the ripples over it. */
function startRiver({ ctx, effects }: Mixer) {
  const level = ctx.createGain();
  level.gain.value = 0;
  level.connect(effects);
  const source = ctx.createBufferSource();
  source.buffer = getNoise(ctx);
  source.loop = true;
  for (const [type, frequency, gain] of [
    ["lowpass", 420, 0.5],
    ["bandpass", 1500, 0.18],
  ] as const) {
    const band = ctx.createBiquadFilter();
    band.type = type;
    band.frequency.value = frequency;
    const share = ctx.createGain();
    share.gain.value = gain;
    source.connect(band).connect(share).connect(level);
  }
  source.start();
  return { level, stop: () => source.stop(ctx.currentTime + 1) };
}

export function setNature(on: boolean) {
  wanted = on;
  if (!on) {
    playing?.river.gain.setTargetAtTime(0, playing.mixer.ctx.currentTime, 0.2);
    playing?.stop();
    playing = null;
    return;
  }
  whenUnlocked((mixer) => {
    if (!wanted || playing) return;
    const river = startRiver(mixer);
    playing = { mixer, river: river.level, stop: river.stop };
    hear(heard);
  });
}

/** Turns the sounds of the village up and down as the camera moves. */
export function hear(next: Surroundings) {
  heard = next;
  playing?.river.gain.setTargetAtTime(next.river * 0.16, playing.mixer.ctx.currentTime, 0.4);
}
