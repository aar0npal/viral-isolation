import { getVolume } from "./volume";

/** Interrupts whatever is being said, like the 2023 companion did for keycard locations. */
export function announce(text: string) {
  globalThis.speechSynthesis?.cancel();
  say(text);
}

/** Reads text aloud, after what is already being said. */
export function say(text: string) {
  const { muted, effects } = getVolume();
  if (muted || effects === 0 || !("speechSynthesis" in globalThis)) return;
  const speech = new SpeechSynthesisUtterance(text);
  speech.pitch = 1.1;
  speech.rate = 1.1;
  speech.volume = effects;
  speechSynthesis.speak(speech);
}
