import type { Mixer } from "./context";

interface Tone {
  /** Seconds from now. */
  at?: number;
  freq: number;
  /** Slides to this frequency by the end. */
  to?: number;
  length: number;
  gain?: number;
  type?: OscillatorType;
}

interface Noise {
  at?: number;
  length: number;
  gain?: number;
  filter?: BiquadFilterType;
  freq: number;
  to?: number;
  q?: number;
}

/** Fast attack, exponential tail. */
function envelope({ ctx, effects }: Mixer, start: number, length: number, peak: number) {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(peak, start + Math.min(0.012, length / 4));
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  gain.connect(effects);
  return gain;
}

function tone(mixer: Mixer, { at = 0, freq, to, length, gain = 0.2, type = "sine" }: Tone) {
  const start = mixer.ctx.currentTime + at;
  const osc = mixer.ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, start + length);
  osc.connect(envelope(mixer, start, length, gain));
  osc.start(start);
  osc.stop(start + length);
}

let noiseBuffer: AudioBuffer | null = null;

export function getNoise(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer) return noiseBuffer;
  noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const samples = noiseBuffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  return noiseBuffer;
}

function noise(mixer: Mixer, { at = 0, length, gain = 0.2, filter = "bandpass", freq, to, q = 1 }: Noise) {
  const start = mixer.ctx.currentTime + at;
  const source = mixer.ctx.createBufferSource();
  source.buffer = getNoise(mixer.ctx);
  source.loop = true;
  const biquad = mixer.ctx.createBiquadFilter();
  biquad.type = filter;
  biquad.Q.value = q;
  biquad.frequency.setValueAtTime(freq, start);
  if (to) biquad.frequency.exponentialRampToValueAtTime(to, start + length);
  source.connect(biquad).connect(envelope(mixer, start, length, gain));
  // A random offset keeps repeated sounds from being identical.
  source.start(start, Math.random());
  source.stop(start + length);
}

const vary = (value: number, amount = 0.15) => value * (1 + (Math.random() * 2 - 1) * amount);

/** Every sound that is not one of the team's recordings. */
export const SYNTH = {
  click: (m) => tone(m, { freq: 520, to: 320, length: 0.05, gain: 0.08, type: "triangle" }),
  tick: (m) => tone(m, { freq: 1500, to: 1150, length: 0.035, gain: 0.16, type: "triangle" }),
  dice: (m) => {
    for (let i = 0; i < 9; i++) {
      const at = i * 0.055 + Math.random() * 0.03;
      noise(m, { at, length: 0.035, gain: 0.35 - i * 0.025, freq: vary(2600, 0.4), q: 4 });
      tone(m, { at, freq: vary(900, 0.3), length: 0.03, gain: 0.06, type: "square" });
    }
  },
  step: (m) => {
    noise(m, { length: 0.09, gain: 0.22, filter: "lowpass", freq: vary(420) });
    noise(m, { at: 0.03, length: 0.06, gain: 0.05, freq: vary(2200) });
  },
  "step-wood": (m) => {
    tone(m, { freq: vary(170), to: 90, length: 0.08, gain: 0.2, type: "triangle" });
    noise(m, { length: 0.05, gain: 0.16, freq: vary(900), q: 2 });
  },
  /** Snow gives way in two short crunches. */
  "step-snow": (m) => {
    noise(m, { length: 0.06, gain: 0.16, freq: vary(3100), q: 1.2 });
    noise(m, { at: 0.05, length: 0.1, gain: 0.12, freq: vary(1900), to: 900, q: 1.5 });
  },
  card: (m) => noise(m, { length: 0.16, gain: 0.16, freq: 1200, to: 5200, q: 0.8 }),
  trap: (m) => {
    noise(m, { length: 0.05, gain: 0.5, filter: "highpass", freq: 2500 });
    for (const freq of [1130, 1790, 2610]) tone(m, { freq, length: 0.35, gain: 0.08, type: "square" });
    tone(m, { freq: 160, to: 60, length: 0.18, gain: 0.35 });
  },
  bite: (m) => {
    tone(m, { freq: 190, to: 55, length: 0.5, gain: 0.3, type: "sawtooth" });
    for (const at of [0.08, 0.17]) noise(m, { at, length: 0.07, gain: 0.45, freq: vary(1500), q: 2 });
    noise(m, { at: 0.2, length: 0.3, gain: 0.2, filter: "lowpass", freq: 900, to: 150 });
  },
  kill: (m) => {
    SYNTH.bite(m);
    tone(m, { at: 0.35, freq: 90, to: 28, length: 1.4, gain: 0.5 });
  },
  /** Two quick breaths through the nose. */
  sniff: (m) => {
    for (const at of [0, 0.2])
      noise(m, { at, length: 0.15, gain: 0.35, filter: "bandpass", freq: vary(1300, 0.1), to: 2900, q: 1.5 });
  },
  vomit: (m) => {
    for (let i = 0; i < 5; i++) {
      noise(m, { at: i * 0.07, length: 0.14, gain: 0.3, freq: vary(700, 0.4), to: 180, q: 5 });
    }
  },
  meow: (m) => {
    tone(m, { freq: 520, to: 860, length: 0.16, gain: 0.07, type: "sawtooth" });
    tone(m, { at: 0.14, freq: 860, to: 480, length: 0.34, gain: 0.07, type: "sawtooth" });
  },
  /** Three hoarse calls, each a little lower than the last. */
  caw: (m) => {
    for (const [i, freq] of [620, 590, 540].entries()) {
      const at = i * 0.42;
      tone(m, { at, freq, to: freq * 0.72, length: 0.24, gain: 0.025, type: "sawtooth" });
      noise(m, { at, length: 0.22, gain: 0.05, freq: 1500, to: 1050, q: 5 });
    }
  },
  whee: (m) => {
    tone(m, { freq: 520, to: 980, length: 0.22, gain: 0.1, type: "triangle" });
    tone(m, { freq: 980, to: 430, length: 0.5, gain: 0.1, type: "triangle", at: 0.2 });
  },
  waltz: (m) => {
    // A barrel organ that has not been tuned for years: one bass note, two chords, and a tune on top.
    const tune = [784, 0, 988, 1175, 988, 784, 880, 0, 740, 587, 740, 880, 784, 988, 1175, 1568, 0, 0];
    tune.forEach((freq, i) => {
      if (freq)
        for (const off of [1, 1.011])
          tone(m, { at: i * 0.21, freq: freq * off, length: 0.24, gain: 0.05, type: "square" });
      const bass = i < 6 || i > 11 ? 196 : 147;
      tone(m, {
        at: i * 0.21,
        freq: i % 3 ? bass * 2 : bass,
        length: 0.2,
        gain: i % 3 ? 0.05 : 0.11,
        type: "triangle",
      });
    });
  },
  squeak: (m) => {
    tone(m, { freq: 900, to: 1500, length: 0.09, gain: 0.12, type: "square" });
    tone(m, { at: 0.12, freq: 1500, to: 800, length: 0.16, gain: 0.12, type: "square" });
  },
  hoot: (m) => {
    tone(m, { freq: 420, to: 380, length: 0.22, gain: 0.2 });
    tone(m, { at: 0.34, freq: 430, to: 340, length: 0.55, gain: 0.22 });
  },
  ribbit: (m) => {
    for (const at of [0, 0.2]) {
      for (let i = 0; i < 5; i++)
        tone(m, { at: at + i * 0.022, freq: 190 + i * 24, length: 0.03, gain: 0.16, type: "square" });
    }
  },
  static: (m) => {
    noise(m, { length: 0.5, gain: 0.12, freq: 3200, q: 0.4 });
    tone(m, { at: 0.35, freq: 760, to: 640, length: 0.5, gain: 0.05, type: "sawtooth" });
    noise(m, { at: 0.8, length: 0.6, gain: 0.12, freq: 2600, to: 3800, q: 0.4 });
  },
  groan: (m) => tone(m, { freq: 120, to: 78, length: 0.9, gain: 0.2, type: "sawtooth" }),
  plink: (m) => {
    tone(m, { freq: 1900, length: 0.5, gain: 0.12 });
    tone(m, { at: 0.03, freq: 2850, length: 0.4, gain: 0.07 });
    tone(m, { at: 0.45, freq: 300, to: 900, length: 0.09, gain: 0.14 });
  },
  plop: (m) => tone(m, { freq: 260, to: 880, length: 0.11, gain: 0.22 }),
  pop: (m) => tone(m, { freq: 340, to: 760, length: 0.07, gain: 0.2, type: "triangle" }),
  door: (m) => {
    for (let i = 0; i < 7; i++) {
      tone(m, { at: i * 0.06, freq: vary(210 + i * 18, 0.05), length: 0.07, gain: 0.05, type: "sawtooth" });
    }
    noise(m, { at: 0.45, length: 0.12, gain: 0.35, filter: "lowpass", freq: 300 });
  },
  gate: (m) => {
    for (const [i, freq] of [660, 880].entries())
      tone(m, { at: i * 0.13, freq, length: 0.12, gain: 0.1, type: "square" });
    noise(m, { at: 0.32, length: 0.9, gain: 0.3, filter: "lowpass", freq: 500, to: 120 });
    tone(m, { at: 1.1, freq: 85, to: 45, length: 0.4, gain: 0.45 });
  },
  cure: (m) => {
    for (const [i, freq] of [523, 659, 784, 1047].entries()) tone(m, { at: i * 0.09, freq, length: 0.6, gain: 0.12 });
  },
  hit: (m) => {
    noise(m, { length: 0.07, gain: 0.5, freq: 1800 });
    for (const freq of [430, 1010]) tone(m, { freq, length: 0.4, gain: 0.14, type: "triangle" });
    tone(m, { freq: 140, to: 50, length: 0.2, gain: 0.4 });
  },
  crash: (m) => {
    noise(m, { length: 0.35, gain: 0.4, filter: "lowpass", freq: 900, to: 120 });
    noise(m, { at: 0.05, length: 0.15, gain: 0.15, freq: 2400 });
  },
  skill: (m) => {
    tone(m, { freq: 70, to: 210, length: 0.7, gain: 0.25, type: "sawtooth" });
    tone(m, { at: 0.1, freq: 74, to: 223, length: 0.7, gain: 0.2, type: "sawtooth" });
  },
  turn: (m) => {
    tone(m, { freq: 330, length: 0.18, gain: 0.08, type: "triangle" });
    tone(m, { at: 0.1, freq: 440, length: 0.3, gain: 0.08, type: "triangle" });
  },
  /** The crack comes a moment after the flash, then it rolls away. */
  thunder: (m) => {
    noise(m, { at: 0.35, length: 0.3, gain: 0.3, freq: 1800, to: 300, q: 0.5 });
    noise(m, { at: 0.5, length: 2.6, gain: 0.5, freq: 160, to: 50, q: 0.6 });
  },
  round: (m) => tone(m, { freq: 110, length: 1.6, gain: 0.22, type: "triangle" }),
  heartbeat: (m) => {
    tone(m, { freq: 62, to: 40, length: 0.16, gain: 0.55 });
    tone(m, { at: 0.22, freq: 54, to: 36, length: 0.2, gain: 0.4 });
  },
  win: (m) => {
    for (const [i, freq] of [392, 494, 587, 784].entries()) {
      tone(m, { at: i * 0.16, freq, length: 1.1, gain: 0.13, type: "triangle" });
    }
  },
  lose: (m) => {
    for (const [i, freq] of [311, 294, 233, 156].entries()) {
      tone(m, { at: i * 0.28, freq, to: freq * 0.94, length: 1.2, gain: 0.13, type: "sawtooth" });
    }
  },
} satisfies Record<string, (mixer: Mixer) => void>;

export type SynthName = keyof typeof SYNTH;
