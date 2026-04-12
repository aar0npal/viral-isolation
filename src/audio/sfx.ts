import { caption } from "./captions";
import { getMixer } from "./context";
import type { SampleName } from "./samples";
import { playSample, SAMPLES } from "./samples";
import type { SynthName } from "./synth";
import { SYNTH } from "./synth";

export type SoundName = SynthName | SampleName;

const isSample = (name: string): name is SampleName => (SAMPLES as readonly string[]).includes(name);
export const isSoundName = (name: string): name is SoundName => isSample(name) || Object.hasOwn(SYNTH, name);

export const sfx = {
  play(name: SoundName) {
    caption(name);
    // Sounds asked for before the first gesture are dropped. Playing them late would be confusing.
    const mixer = getMixer();
    if (!mixer) return;
    // The alarm recording is much louder than the rest.
    if (isSample(name)) playSample(name, name === "alarm" ? 0.2 : undefined);
    else SYNTH[name](mixer);
  },
};
