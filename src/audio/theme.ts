import { getSettings } from "../ui/settings";
import { seasonFor } from "../scene/season";
import { dayOf } from "../session/daily";
import type { Mixer } from "./context";
import { whenUnlocked } from "./context";

/** Notes are semitones above this A. */
const ROOT = 220;
const BEAT = 0.46;

/** A lullaby in A minor for a music box: a beat, then a note. The last bar leaves the tune open. */
const TUNE: readonly (readonly [beat: number, semitone: number])[] = [
  [0, 12],
  [1, 15],
  [2, 19],
  [3, 17],
  [4, 15],
  [5, 14],
  [6, 12],
  [9, 12],
  [10, 14],
  [11, 15],
  [12, 14],
  [13, 11],
  [14, 7],
  [18, 12],
  [19, 15],
  [20, 19],
  [21, 20],
  [22, 19],
  [23, 15],
  [24, 17],
  [27, 14],
  [28, 15],
  [29, 14],
  [30, 11],
  [31, 14],
  [32, 12],
];
const BASS: readonly (readonly [beat: number, semitone: number])[] = [
  [0, 0],
  [6, -4],
  [12, -5],
  [18, 0],
  [24, -7],
  [30, -5],
];
/** Beats of a bar on which the sleigh shakes, and how hard. */
const SHAKES = [
  [0, 1],
  [1, 0.45],
  [2, 0.7],
  [2.5, 0.35],
] as const;
/** Beats before it starts again, with a rest at the end. */
const LENGTH = 42;

let stop: (() => void) | null = null;
let wanted = false;

function pluck({ ctx }: Mixer, out: AudioNode, at: number, semitone: number, gain: number, ring: number) {
  const freq = ROOT * 2 ** (semitone / 12);
  // A music box is a pure note with one bright, short overtone.
  for (const [ratio, share, length] of [
    [1, 1, ring],
    [4, 0.22, ring / 5],
  ] as const) {
    const osc = ctx.createOscillator();
    osc.frequency.value = freq * ratio;
    const level = ctx.createGain();
    level.gain.setValueAtTime(0.0001, at);
    level.gain.exponentialRampToValueAtTime(gain * share, at + 0.006);
    level.gain.exponentialRampToValueAtTime(0.0001, at + length);
    osc.connect(level).connect(out);
    osc.start(at);
    osc.stop(at + length);
  }
}

/** A strap of small bells: high notes that do not agree, shaken once. */
function jingle({ ctx }: Mixer, out: AudioNode, at: number, gain: number) {
  const level = ctx.createGain();
  level.gain.setValueAtTime(0.0001, at);
  level.gain.exponentialRampToValueAtTime(gain, at + 0.008);
  level.gain.exponentialRampToValueAtTime(0.0001, at + 0.28);
  level.connect(out);
  for (const freq of [4180, 5270, 6130, 7460]) {
    const osc = ctx.createOscillator();
    osc.frequency.value = freq;
    osc.connect(level);
    osc.start(at);
    osc.stop(at + 0.28);
  }
}

function start(mixer: Mixer) {
  const { ctx, music } = mixer;
  const out = ctx.createGain();
  out.gain.value = 0.5;
  out.connect(music);
  let timer: ReturnType<typeof setTimeout>;
  const play = () => {
    const from = ctx.currentTime + 0.1;
    // The spring winds down a little towards the end.
    const time = (beat: number) => from + beat * BEAT + (beat / LENGTH) ** 3 * 1.6;
    for (const [beat, semitone] of TUNE) pluck(mixer, out, time(beat), semitone, 0.14, 1.8);
    for (const [beat, semitone] of BASS) pluck(mixer, out, time(beat), semitone, 0.1, 3.2);
    if (seasonFor(dayOf(new Date()), getSettings().village) === "winter") {
      for (let bar = 0; bar < 36; bar += 3)
        for (const [beat, force] of SHAKES) jingle(mixer, out, time(bar + beat), 0.018 * force);
    }
    timer = setTimeout(play, LENGTH * BEAT * 1000 + 1600);
  };
  play();
  return () => {
    clearTimeout(timer);
    out.gain.setTargetAtTime(0, ctx.currentTime, 0.25);
    setTimeout(() => out.disconnect(), 1500);
  };
}

/** The tune behind the title screen. */
export function setTheme(on: boolean) {
  wanted = on;
  if (!on) {
    stop?.();
    stop = null;
    return;
  }
  whenUnlocked((mixer) => {
    if (wanted && !stop) stop = start(mixer);
  });
}
