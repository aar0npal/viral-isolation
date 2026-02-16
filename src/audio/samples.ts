import type { Mixer } from "./context";
import { whenUnlocked } from "./context";

/** The team's 2023 recordings, in /sfx. */
export const SAMPLES = [
  "alarm",
  "boulder",
  "earthquake",
  "falling-tree",
  "leg-cramp",
  "lucky-day",
  "nothing-happen",
  "panic-attack",
  "rain",
  "random-distraction",
  "rat-snack",
] as const;

export type SampleName = (typeof SAMPLES)[number];

const MAX_SECONDS = 8;
const FADE_SECONDS = 1.2;
const buffers = new Map<SampleName, Promise<AudioBuffer>>();

function load(ctx: AudioContext, name: SampleName): Promise<AudioBuffer> {
  const known = buffers.get(name);
  if (known) return known;
  const loading = fetch(`/sfx/${name}.mp3`)
    .then((response) => {
      if (!response.ok) throw new Error(`Could not load sound "${name}" (${response.status})`);
      return response.arrayBuffer();
    })
    .then((data) => ctx.decodeAudioData(data));
  buffers.set(name, loading);
  // Forget failures so the next play tries again.
  loading.catch(() => buffers.delete(name));
  return loading;
}

async function start({ ctx, effects }: Mixer, name: SampleName, options: { gain: number; loop: boolean }) {
  const buffer = await load(ctx, name);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = options.loop;
  const level = ctx.createGain();
  level.gain.value = options.gain;
  source.connect(level).connect(effects);
  source.start();
  return { ctx, source, level };
}

type Playing = Awaited<ReturnType<typeof start>>;

function fadeOut({ source, level }: Playing, at: number) {
  level.gain.setValueAtTime(level.gain.value, at);
  level.gain.linearRampToValueAtTime(0, at + FADE_SECONDS);
  source.stop(at + FADE_SECONDS);
}

/** Plays a recording once and fades long ones out at about 8 seconds. */
export function playSample(name: SampleName, gain = 0.7) {
  whenUnlocked((mixer) => {
    start(mixer, name, { gain, loop: false })
      .then((playing) => fadeOut(playing, mixer.ctx.currentTime + MAX_SECONDS - FADE_SECONDS))
      .catch((error: unknown) => console.warn(error));
  });
}

let raining = false;
let rain: Playing | null = null;

/** Rain keeps falling until the event ends, as the design document asks. */
export function setRain(on: boolean) {
  if (on === raining) return;
  raining = on;
  if (!on) {
    if (rain) fadeOut(rain, rain.ctx.currentTime);
    rain = null;
    return;
  }
  whenUnlocked((mixer) => {
    if (!raining) return;
    start(mixer, "rain", { gain: 0.35, loop: true })
      .then((playing) => {
        // The rain may have stopped, or restarted, while the file loaded.
        if (raining && !rain) rain = playing;
        else playing.source.stop();
      })
      .catch((error: unknown) => {
        raining = false;
        console.warn(error);
      });
  });
}
