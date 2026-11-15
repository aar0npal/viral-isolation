import type { Mixer } from "./context";
import { whenUnlocked } from "./context";
import { getNoise } from "./synth";

/** What the player would hear if they stood where the camera looks. */
export interface Surroundings {
  /** 0 is far from the river, 1 is on its bank. */
  river: number;
  /** 0 is dusk, 1 is midnight. */
  night: number;
}

let heard: Surroundings = { river: 0, night: 0 };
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

/** One cricket: three quick rubs of the wings, somewhere to the left or the right. */
function chirp({ ctx, effects }: Mixer, loudness: number) {
  const side = ctx.createStereoPanner();
  side.pan.value = Math.random() * 2 - 1;
  side.connect(effects);
  const pitch = 3900 + Math.random() * 700;
  for (let rub = 0; rub < 3; rub++) {
    const start = ctx.currentTime + rub * 0.055;
    const wings = ctx.createOscillator();
    wings.frequency.value = pitch;
    const level = ctx.createGain();
    level.gain.setValueAtTime(0, start);
    level.gain.linearRampToValueAtTime(loudness, start + 0.012);
    level.gain.linearRampToValueAtTime(0, start + 0.04);
    wings.connect(level).connect(side);
    wings.start(start);
    wings.stop(start + 0.05);
  }
}

let crickets: ReturnType<typeof setTimeout> | undefined;

/** They get bolder as the night goes on. Rain silences them. */
function sing(mixer: Mixer) {
  if (heard.night > 0.2) chirp(mixer, 0.012 * heard.night * (0.5 + Math.random() * 0.5));
  crickets = setTimeout(() => sing(mixer), 350 + Math.random() * 1400);
}

export function setNature(on: boolean) {
  wanted = on;
  if (!on) {
    clearTimeout(crickets);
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
    sing(mixer);
  });
}

/** Turns the sounds of the village up and down as the camera moves. */
export function hear(next: Surroundings) {
  heard = next;
  playing?.river.gain.setTargetAtTime(next.river * 0.16, playing.mixer.ctx.currentTime, 0.4);
}
