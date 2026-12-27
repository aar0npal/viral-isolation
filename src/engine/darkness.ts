import { distancesTo } from "../board/distance";
import { isActive, isSurvivor, survivors, viral } from "./queries";
import type { GameState, PlayerId } from "./types";

/** In the dark, survivors make out the Viral from this many steps. */
export const SIGHT = 6;

const ON_FOOT = { shortcuts: false, climbs: false, houses: true };

/** Remembers whether any healthy survivor sees or smells the Viral right now, and where they last did. */
export function lookAround(draft: GameState) {
  if (!draft.rules.dark) return;
  const { pos } = viral(draft);
  const steps = distancesTo(pos, ON_FOOT);
  const now =
    Boolean(draft.scent) ||
    survivors(draft).some((s) => isActive(s) && !s.infected && (steps.get(s.pos) ?? Infinity) <= SIGHT);
  draft.sighting = { at: now ? pos : draft.sighting.at, now };
}

/** Whether the dark hides the Viral from this player. The infected feel where it is, and nobody hides once it is over. */
export function isHiddenFrom(state: GameState, id: PlayerId | null): boolean {
  if (!state.rules.dark || state.sighting.now || state.phase.kind === "over") return false;
  const player = id === null ? null : state.players[id];
  // With nobody to keep it from, people who only watch the bots may see everything.
  if (!player) return Object.values(state.players).some((other) => !other.bot);
  return isSurvivor(player) && !player.infected;
}

/** The game as this player knows it: a hidden Viral stands where it was last seen. */
export function inTheDark<S extends GameState>(state: S, id: PlayerId | null): S {
  if (!isHiddenFrom(state, id)) return state;
  const hunter = viral(state);
  const at = state.sighting.at;
  const hunting = state.order[state.turn] === hunter.id && "trail" in state.phase;
  return {
    ...state,
    players: { ...state.players, [hunter.id]: { ...hunter, pos: at } },
    phase: hunting ? { ...state.phase, trail: [at] } : state.phase,
  };
}
