import { useSyncExternalStore } from "react";
import * as z from "zod";
import { readStored, writeStored } from "./storage";

const KEY = "viral-isolation:settings";

const settingsSchema = z.object({
  speed: z.enum(["calm", "normal", "fast"]),
  vibrate: z.boolean(),
  captions: z.boolean().default(false),
  autoRoll: z.boolean().default(false),
  nameTags: z.boolean().default(false),
  textSize: z.enum(["normal", "large", "largest"]).default("normal"),
  seenHints: z.array(z.string()).default([]),
  /** Whether the village cat knows this player. She gives her friends a hat. */
  petted: z.boolean().default(false),
});
export type Settings = z.infer<typeof settingsSchema>;

const DEFAULTS: Settings = {
  speed: "normal",
  vibrate: true,
  captions: false,
  autoRoll: false,
  nameTags: false,
  textSize: "normal",
  seenHints: [],
  petted: false,
};

/** Multiplies every pause a bot takes. */
export const PACE: Record<Settings["speed"], number> = { calm: 1.7, normal: 1, fast: 0.4 };

const TEXT_SIZES: Record<Settings["textSize"], string> = { normal: "", large: "112.5%", largest: "125%" };

let settings = readStored(KEY, settingsSchema) ?? DEFAULTS;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

export function changeSettings(patch: Partial<Settings>) {
  settings = { ...settings, ...patch };
  writeStored(KEY, settings);
  applyTextSize();
  for (const listener of listeners) listener();
}

/** Every size in the app is in rem, so the root size scales them all. */
export function applyTextSize() {
  document.documentElement.style.fontSize = TEXT_SIZES[settings.textSize];
}

export const getSettings = () => settings;

export const useSettings = () => useSyncExternalStore(subscribe, () => settings);

/** Buzzes a phone in the player's hand. Does nothing on devices without a motor. */
export function buzz(pattern: number | number[]) {
  if (settings.vibrate) navigator.vibrate?.(pattern);
}
