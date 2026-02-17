import type { Mixer } from "./context";
import { whenUnlocked } from "./context";
import { getNoise, SYNTH } from "./synth";

/** Semitones above the drone. Minor seconds and tritones, so it never settles. */
const UNEASY = [0, 1, 3, 6, 7, 8, 13];
const ROOT = 55;

let wanted = false;
let stopAmbience: (() => void) | null = null;

/** Two detuned drones, wind, and a lonely note every few seconds. */
function startAmbience({ ctx, music }: Mixer): () => void {
  const bed = ctx.createGain();
  bed.gain.setValueAtTime(0, ctx.currentTime);
  bed.gain.linearRampToValueAtTime(0.35, ctx.currentTime + 4);
  bed.connect(music);

  const drones = [ROOT, ROOT * 1.006].map((freq) => {
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.value = freq;
    const dark = ctx.createBiquadFilter();
    dark.frequency.value = 160;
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
    timer = setTimeout(lonelyNote, 5000 + Math.random() * 9000);
  };
  timer = setTimeout(lonelyNote, 3000);

  return () => {
    clearTimeout(timer);
    const end = ctx.currentTime + 1.5;
    bed.gain.cancelScheduledValues(ctx.currentTime);
    bed.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
    for (const source of [...drones, wind, sway]) source.stop(end);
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

let danger = 0;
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
  if (danger > 0) {
    whenUnlocked((mixer) => {
      if (!beat) pulse(mixer);
    });
  }
}
