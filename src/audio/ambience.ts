import type { Mixer } from "./context";
import { whenUnlocked } from "./context";
import { getNoise, SYNTH } from "./synth";

/** Semitones above the drone. Minor seconds and tritones, so it never settles. */
const UNEASY = [0, 1, 3, 6, 7, 8, 13];
const ROOT = 55;
/** Everything in the drone above this is muffled while nothing hunts you. */
const CALM_HZ = 160;

let danger = 0;
let wanted = false;
let stopAmbience: (() => void) | null = null;
/** Lets the music follow the danger while it plays. */
let tighten: ((level: number) => void) | null = null;

/** Two detuned drones, wind, a string for close calls, and a lonely note every few seconds. */
function startAmbience({ ctx, music }: Mixer): () => void {
  const bed = ctx.createGain();
  bed.gain.setValueAtTime(0, ctx.currentTime);
  bed.gain.linearRampToValueAtTime(0.35, ctx.currentTime + 4);
  bed.connect(music);

  const filters: BiquadFilterNode[] = [];
  const drones = [ROOT, ROOT * 1.006].map((freq) => {
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.value = freq;
    const dark = ctx.createBiquadFilter();
    dark.frequency.value = CALM_HZ;
    filters.push(dark);
    const level = ctx.createGain();
    level.gain.value = 0.25;
    osc.connect(dark).connect(level).connect(bed);
    osc.start();
    return osc;
  });

  const wind = ctx.createBufferSource();
  wind.buffer = getNoise(ctx);
  wind.loop = true;
  const gust = ctx.createBiquadFilter();
  gust.type = "bandpass";
  gust.frequency.value = 420;
  gust.Q.value = 2.5;
  const sway = ctx.createOscillator();
  sway.frequency.value = 0.07;
  const swayDepth = ctx.createGain();
  swayDepth.gain.value = 220;
  sway.connect(swayDepth).connect(gust.frequency);
  const windLevel = ctx.createGain();
  windLevel.gain.value = 0.12;
  wind.connect(gust).connect(windLevel).connect(bed);
  wind.start();
  sway.start();

  // A high, trembling string that only joins in when the Viral is near.
  const string = ctx.createOscillator();
  string.type = "sawtooth";
  string.frequency.value = ROOT * 8 * 2 ** (1 / 12);
  const thin = ctx.createBiquadFilter();
  thin.type = "bandpass";
  thin.frequency.value = 1400;
  thin.Q.value = 3;
  const shiver = ctx.createOscillator();
  shiver.frequency.value = 7;
  const shiverDepth = ctx.createGain();
  shiverDepth.gain.value = 0;
  const stringLevel = ctx.createGain();
  stringLevel.gain.value = 0;
  shiver.connect(shiverDepth).connect(stringLevel.gain);
  string.connect(thin).connect(stringLevel).connect(bed);
  string.start();
  shiver.start();

  tighten = (level) => {
    const now = ctx.currentTime;
    for (const filter of filters) filter.frequency.setTargetAtTime(CALM_HZ + level * 420, now, 1.2);
    const near = Math.max(0, level - 0.35);
    stringLevel.gain.setTargetAtTime(near * 0.07, now, 1.5);
    shiverDepth.gain.setTargetAtTime(near * 0.05, now, 1.5);
  };
  tighten(danger);

  let timer: ReturnType<typeof setTimeout>;
  const lonelyNote = () => {
    const semitone = UNEASY[Math.floor(Math.random() * UNEASY.length)]!;
    const osc = ctx.createOscillator();
    osc.frequency.value = ROOT * 4 * 2 ** (semitone / 12);
    const swell = ctx.createGain();
    const now = ctx.currentTime;
    swell.gain.setValueAtTime(0, now);
    swell.gain.linearRampToValueAtTime(0.12, now + 1.5);
    swell.gain.linearRampToValueAtTime(0, now + 5);
    osc.connect(swell).connect(bed);
    osc.start(now);
    osc.stop(now + 5);
    timer = setTimeout(lonelyNote, (5000 + Math.random() * 9000) * (1 - danger * 0.6));
  };
  timer = setTimeout(lonelyNote, 3000);

  return () => {
    clearTimeout(timer);
    tighten = null;
    const end = ctx.currentTime + 1.5;
    bed.gain.cancelScheduledValues(ctx.currentTime);
    bed.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
    for (const source of [...drones, wind, sway, string, shiver]) source.stop(end);
  };
}

export function setAmbience(on: boolean) {
  wanted = on;
  if (!on) {
    stopAmbience?.();
    stopAmbience = null;
    return;
  }
  whenUnlocked((mixer) => {
    if (wanted && !stopAmbience) stopAmbience = startAmbience(mixer);
  });
}

/* ---------- Heartbeat ---------- */

let beat: ReturnType<typeof setTimeout> | null = null;

function pulse(mixer: Mixer) {
  if (danger <= 0) {
    beat = null;
    return;
  }
  SYNTH.heartbeat(mixer);
  beat = setTimeout(() => pulse(mixer), 1300 - danger * 800);
}

/** 0 is safe and silent. 1 is the Viral breathing down your neck. */
export function setDanger(level: number) {
  danger = Math.min(1, Math.max(0, level));
  tighten?.(danger);
  if (danger > 0) {
    whenUnlocked((mixer) => {
      if (!beat) pulse(mixer);
    });
  }
}
