import { getVolume } from "./volume";

/** Reads text aloud, like the 2023 companion did for keycard locations. */
export function announce(text: string) {
  const { muted, effects } = getVolume();
  if (muted || effects === 0 || !("speechSynthesis" in globalThis)) return;
  const speech = new SpeechSynthesisUtterance(text);
  speech.pitch = 1.1;
  speech.rate = 1.1;
  speech.volume = effects;
  speechSynthesis.cancel();
  speechSynthesis.speak(speech);
}
