import type { GameState, PlayerId } from "./types";

/** What one player is allowed to know. Safe to send to their browser. */
export interface GameView extends GameState {
  viewer: PlayerId | null;
  handSizes: Record<PlayerId, number>;
  deckSize: number;
}

/** Hides other hands, the deck order, the dice seed and secret keycard houses. */
export function viewFor(state: GameState, viewer: PlayerId | null): GameView {
  const handSizes: Record<PlayerId, number> = {};
  const players: GameState["players"] = {};
  const over = state.phase.kind === "over";
  const hunter = viewer !== null && state.players[viewer]?.role === "viral";
  const watchingOwnTurn = hunter && state.order[state.turn] === viewer;

  for (const [id, player] of Object.entries(state.players)) {
    if (player.role === "viral") {
      players[id] = player;
      continue;
    }
    handSizes[id] = player.items.length;
    const peeked = watchingOwnTurn && state.flags.peeked === id;
    const showHand = over || id === viewer || peeked;
    // Survivors do not know their own keycard house until it is announced.
    const showHouse = over || state.announced;
    players[id] = { ...player, items: showHand ? player.items : [], keycardHouse: showHouse ? player.keycardHouse : 0 };
  }

  return {
    ...state,
    players,
    rng: 0,
    deck: [],
    flags: { ...state.flags, peeked: watchingOwnTurn ? state.flags.peeked : null },
    viewer,
    handSizes,
    deckSize: state.deck.length,
  };
}
