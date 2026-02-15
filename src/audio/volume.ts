import { useSyncExternalStore } from "react";
import * as z from "zod";

const KEY = "viral-isolation:volume";

const volumeSchema = z.object({
  music: z.number().min(0).max(1),
  effects: z.number().min(0).max(1),
  muted: z.boolean(),
});

export type Volume = z.infer<typeof volumeSchema>;

const DEFAULTS: Volume = { music: 0.5, effects: 0.8, muted: false };

function load(): Volume {
  try {
    return volumeSchema.parse(JSON.parse(localStorage.getItem(KEY) ?? ""));
  } catch {
    // Nothing saved, storage blocked, or an old format.
    return DEFAULTS;
  }
}

let volume = load();
const listeners = new Set<() => void>();

export const getVolume = () => volume;

export function subscribeVolume(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export function setVolume(patch: Partial<Volume>) {
  volume = volumeSchema.parse({ ...volume, ...patch });
  try {
    localStorage.setItem(KEY, JSON.stringify(volume));
  } catch {
    // Private windows may refuse storage. The setting still applies until the tab closes.
  }
  for (const listener of listeners) listener();
}

/** `[volume, setVolume]`, shared by every component and the audio engine. */
export function useVolume(): [Volume, typeof setVolume] {
  return [useSyncExternalStore(subscribeVolume, getVolume, () => DEFAULTS), setVolume];
}
