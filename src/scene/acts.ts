import type { LogEntry, PlayerId } from "../engine";

/** Something a piece acts out on the spot. */
export type Act = "lunge" | "swing" | "hurt" | "cheer" | "mutate";

export const ACT_SECONDS: Record<Act, number> = { lunge: 0.6, swing: 0.55, hurt: 0.8, cheer: 0.9, mutate: 1.1 };

/** Who acts out a log entry, and how. A bite moves two pieces. */
export function actsFor(entry: LogEntry, viralId: PlayerId): { who: PlayerId; act: Act }[] {
  switch (entry.type) {
    case "infect":
      return [
        ...(entry.by === "bite" ? [{ who: viralId, act: "lunge" as const }] : []),
        { who: entry.player, act: "hurt" },
      ];
    case "kill":
      return [{ who: viralId, act: "lunge" }];
    case "block":
      return [
        { who: entry.player, act: "swing" },
        { who: viralId, act: "hurt" },
      ];
    case "house":
      return entry.found === "nothing" ? [] : [{ who: entry.player, act: "cheer" }];
    case "item":
      return entry.item === "cure" && entry.target ? [{ who: entry.target, act: "cheer" }] : [];
    case "give":
      return [{ who: entry.target, act: "cheer" }];
    case "blocked":
      return [{ who: entry.player, act: entry.tanked ? "swing" : "hurt" }];
    case "skill":
      return [{ who: entry.player, act: "mutate" }];
    default:
      return [];
  }
}

/** How far the body leans, hops, turns and grows, `t` of the way through an act. */
export function pose(act: Act, t: number): { lean: number; hop: number; spin: number; grow: number } {
  const arc = Math.sin(t * Math.PI);
  switch (act) {
    case "lunge":
      return { lean: arc * 0.75, hop: arc * 0.35, spin: 0, grow: 1 + arc * 0.12 };
    case "swing":
      return { lean: arc * 0.25, hop: arc * 0.12, spin: (1 - (1 - t) ** 3) * Math.PI * 2, grow: 1 };
    case "hurt":
      return { lean: Math.sin(t * Math.PI * 6) * (1 - t) * 0.35, hop: 0, spin: 0, grow: 1 - arc * 0.08 };
    case "cheer":
      return { lean: 0, hop: Math.abs(Math.sin(t * Math.PI * 2)) * 0.42, spin: 0, grow: 1 };
    case "mutate":
      return { lean: Math.sin(t * Math.PI * 14) * arc * 0.1, hop: 0, spin: 0, grow: 1 + arc * 0.35 };
  }
}
