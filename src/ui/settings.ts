import { useSyncExternalStore } from "react";
import * as z from "zod";
import { VILLAGE_LOOKS } from "../session/villages";
import { readStored, writeStored } from "./storage";

const KEY = "viral-isolation:settings";

const settingsSchema = z.object({
  speed: z.enum(["calm", "normal", "fast"]),
  vibrate: z.boolean(),
  captions: z.boolean().default(false),
  /** Rolls the dice when the phone is shaken. */
  shake: z.boolean().default(false),
  /** Reads events aloud. */
  narrate: z.boolean().default(false),
  /** Sends a note when it is your turn and you look at something else. */
  notify: z.boolean().default(false),
  autoRoll: z.boolean().default(false),
  nameTags: z.boolean().default(false),
  textSize: z.enum(["normal", "large", "largest"]).default("normal"),
  dice: z.enum(["bone", "blood", "slime", "ink"]).default("bone"),
  /** Simple graphics save the battery. */
  graphics: z.enum(["full", "simple"]).default("full"),
  /** What the village wears in games on this device. Online the host decides. */
  village: z.enum(VILLAGE_LOOKS).default("plain"),
  /** How much light the village gets. 1 is as we painted it. */
  light: z.number().min(0.6).max(1.8).default(1),
  /** Black panels, pale edges and no faded text. */
  contrast: z.boolean().default(false),
  /** Puts the camera and the main buttons under the left thumb. */
  leftHanded: z.boolean().default(false),
  /** On top of what the device asks for. */
  lessMotion: z.boolean().default(false),
  /** The keys a player chose over the usual ones, by shortcut name. */
  keys: z.record(z.string(), z.string()).default({}),
  seenHints: z.array(z.string()).default([]),
  /** Whether the village cat knows this player. She gives her friends a hat. */
  petted: z.boolean().default(false),
  /** The hidden things this player found, in order. */
  secrets: z.array(z.string()).default([]),
});
export type Settings = z.infer<typeof settingsSchema>;

const DEFAULTS: Settings = {
  speed: "normal",
  vibrate: true,
  captions: false,
  narrate: false,
  shake: false,
  notify: false,
  autoRoll: false,
  nameTags: false,
  textSize: "normal",
  dice: "bone",
  graphics: "full",
  village: "plain",
  light: 1,
  contrast: false,
  leftHanded: false,
  lessMotion: false,
  keys: {},
  seenHints: [],
  petted: false,
  secrets: [],
};

/** Multiplies every pause a bot takes. */
export const PACE: Record<Settings["speed"], number> = { calm: 1.7, normal: 1, fast: 0.4 };

/** The body and the pips of each set of dice. */
export const DICE: Record<Settings["dice"], { name: string; body: string; pip: string }> = {
  bone: { name: "Bone", body: "#f0e8d8", pip: "#c4161c" },
  blood: { name: "Blood", body: "#a81319", pip: "#f4efe6" },
  slime: { name: "Slime", body: "#4fae3a", pip: "#0d1a0a" },
  ink: { name: "Ink", body: "#25212e", pip: "#d8cf3a" },
};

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
  applySettings();
  for (const listener of listeners) listener();
}

/** Hands CSS what it needs. Every size in the app is in rem, so the root size scales them all. */
export function applySettings() {
  const root = document.documentElement;
  root.style.fontSize = TEXT_SIZES[settings.textSize];
  root.toggleAttribute("data-less-motion", settings.lessMotion);
  root.toggleAttribute("data-contrast", settings.contrast);
}

export const getSettings = () => settings;

export const useSettings = () => useSyncExternalStore(subscribe, () => settings);

/** Buzzes a phone in the player's hand. Does nothing on devices without a motor. */
export function buzz(pattern: number | number[]) {
  if (settings.vibrate) navigator.vibrate?.(pattern);
}
