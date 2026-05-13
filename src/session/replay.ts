import type { GameState } from "../engine";
import { applyAction, createGame, viewFor } from "../engine";
import type { SavedGame } from "./save";
import type { Session } from "./session";
import { SnapshotStore } from "./session";

/** Pause after a move, in milliseconds at normal speed. */
const PAUSE = { step: 330, other: 1000 };

/** Plays a finished game again from its moves. It can jump to any moment. */
export class ReplaySession implements Session {
  readonly mode = "local";
  /** The game after every move. The first entry is the opening position. */
  readonly #states: GameState[];
  readonly #moves: SavedGame["moves"];
  #store = new SnapshotStore();
  #timer: ReturnType<typeof setTimeout> | undefined;
  #at = 0;
  #speed = 1;

  /** Throws `RuleError` when the game was played under older rules. */
  constructor({ seats, seed, rules, moves }: SavedGame) {
    this.#moves = moves;
    let state = createGame(seats, seed, rules);
    this.#states = [state, ...moves.map(({ by, action }) => (state = applyAction(state, by, action)))];
    this.#publish();
  }

  subscribe = this.#store.subscribe;
  getSnapshot = this.#store.getSnapshot;
  /** Nobody plays in a replay. */
  send() {}

  get position() {
    return this.#at;
  }
  get length() {
    return this.#moves.length;
  }
  get playing() {
    return this.#timer !== undefined;
  }
  get speed() {
    return this.#speed;
  }

  open() {
    if (this.#at === this.length) this.#at = 0;
    this.#queue();
    this.#publish();
  }

  close() {
    clearTimeout(this.#timer);
    this.#timer = undefined;
    this.#publish();
  }

  setSpeed(speed: number) {
    this.#speed = speed;
    this.#publish();
  }

  seek(to: number) {
    this.#at = Math.max(0, Math.min(this.length, to));
    if (this.playing) this.#queue();
    this.#publish();
  }

  /** Jumps to the start of the previous or next turn. */
  skipTurn(direction: -1 | 1) {
    const turnOf = (at: number) => `${this.#states[at]!.round}/${this.#states[at]!.turn}`;
    let to = this.#at + direction;
    if (direction === 1) while (to < this.length && turnOf(to) === turnOf(this.#at)) to++;
    else while (to > 0 && turnOf(to - 1) === turnOf(to)) to--;
    this.seek(to);
  }

  #queue() {
    clearTimeout(this.#timer);
    const next = this.#moves[this.#at];
    if (!next) return (this.#timer = undefined);
    const pause = next.action.type === "step" ? PAUSE.step : PAUSE.other;
    this.#timer = setTimeout(() => {
      this.#at++;
      this.#queue();
      this.#publish();
    }, pause / this.#speed);
  }

  #publish() {
    const state = this.#states[this.#at]!;
    // The game is over, so there is nothing left to hide.
    this.#store.update({
      view: { ...viewFor(state, null), players: state.players, phase: state.phase, viralHidden: false },
    });
  }
}
