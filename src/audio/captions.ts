import type { SoundName } from "./sfx";

/** What each sound says in words, for people who play without sound. Clicks and dice are already visible. */
export const CAPTIONS: Partial<Record<SoundName, string>> = {
  alarm: "Alarm blares",
  boulder: "Rocks crash down",
  earthquake: "The ground rumbles",
  "falling-tree": "A tree cracks and falls",
  "leg-cramp": "A groan of pain",
  "lucky-day": "A cheerful chime",
  "nothing-happen": "Crickets",
  "panic-attack": "Fast, shallow breathing",
  "random-distraction": "Something clatters far away",
  "rat-snack": "A rat squeaks",
  door: "A door creaks",
  meow: "Meow",
  caw: "Crows call",
  whee: "Whee!",
  waltz: "A barrel organ plays",
  squeak: "Squeak",
  hoot: "An owl hoots",
  ribbit: "A frog croaks",
  static: "Radio static",
  groan: "Something groans",
  plink: "A coin drops into water",
  plop: "Plop",
  pop: "Pop",
  gate: "Metal scrapes open",
  trap: "A trap snaps shut",
  hit: "A heavy thud",
  bite: "A wet bite",
  sniff: "Something sniffs the air",
  vomit: "Retching",
  crash: "A crash",
  kill: "A scream, cut short",
  skill: "Bones crack and grow",
  cure: "A pill bottle rattles",
  thunder: "Thunder",
  round: "A bell tolls",
};

const listeners = new Set<(text: string) => void>();

export function onCaption(listener: (text: string) => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export function caption(name: SoundName) {
  const text = CAPTIONS[name];
  if (text) for (const listener of listeners) listener(text);
}
