import { useSyncExternalStore } from "react";
import * as z from "zod";
import { readStored, writeStored } from "./storage";

const KEY = "viral-isolation:settings";

const settingsSchema = z.object({
  speed: z.enum(["calm", "normal", "fast"]),
  vibrate: z.boolean(),
  seenHints: z.array(z.string()).default([]),
});
export type Settings = z.infer<typeof settingsSchema>;

const DEFAULTS: Settings = { speed: "normal", vibrate: true, seenHints: [] };

/** Multiplies every pause a bot takes. */
export const PACE: Record<Settings["speed"], number> = { calm: 1.7, normal: 1, fast: 0.4 };

let settings = readStored(KEY, settingsSchema) ?? DEFAULTS;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

export function changeSettings(patch: Partial<Settings>) {
  settings = { ...settings, ...patch };
  writeStored(KEY, settings);
  for (const listener of listeners) listener();
}

export const useSettings = () => useSyncExternalStore(subscribe, () => settings);

/** Buzzes a phone in the player's hand. Does nothing on devices without a motor. */
export function buzz(pattern: number | number[]) {
  if (settings.vibrate) navigator.vibrate?.(pattern);
}
