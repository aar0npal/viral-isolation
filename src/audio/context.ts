import { getVolume, subscribeVolume } from "./volume";

export interface Mixer {
  ctx: AudioContext;
  music: GainNode;
  effects: GainNode;
}

let mixer: Mixer | null = null;
const waiting = new Set<(mixer: Mixer) => void>();

function applyVolume({ ctx, music, effects }: Mixer) {
  const volume = getVolume();
  const audible = volume.muted ? 0 : 1;
  music.gain.setTargetAtTime(volume.music * audible, ctx.currentTime, 0.05);
  effects.gain.setTargetAtTime(volume.effects * audible, ctx.currentTime, 0.02);
}

function start() {
  if (mixer) return void mixer.ctx.resume();
  const ctx = new AudioContext();
  // Several stings can overlap, so squash peaks instead of clipping.
  const limiter = ctx.createDynamicsCompressor();
  limiter.connect(ctx.destination);
  const music = ctx.createGain();
  const effects = ctx.createGain();
  music.connect(limiter);
  effects.connect(limiter);
  mixer = { ctx, music, effects };
  applyVolume(mixer);
  for (const listener of waiting) listener(mixer);
  waiting.clear();
}

subscribeVolume(() => mixer && applyVolume(mixer));

// Browsers keep audio silent until the person interacts with the page.
if (typeof window !== "undefined") {
  for (const gesture of ["pointerdown", "keydown"]) window.addEventListener(gesture, start, { capture: true });
}

/** Null until the first click or key press. */
export const getMixer = () => mixer;

/** Runs now if audio is unlocked, otherwise at the first gesture. */
export function whenUnlocked(run: (mixer: Mixer) => void) {
  if (mixer) run(mixer);
  else waiting.add(run);
}
