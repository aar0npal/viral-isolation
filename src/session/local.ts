import type { Action, GameState, PlayerId, Seat } from "../engine";
import { actors, applyAction, chooseAction, createGame, getPlayer, RuleError, viewFor } from "../engine";
import type { Session } from "./session";
import { SnapshotStore } from "./session";

/** Long enough to follow what a bot does, short enough not to bore. */
const BOT_DELAY = { step: 330, other: 900 };

export interface LocalOptions {
  seats: Seat[];
  seed: number;
  /** Multiplies bot delays. Tests use 0. */
  pace?: number;
}

/** A whole game in one browser: people share the screen and bots fill the other seats. */
export class LocalSession implements Session {
  readonly mode = "local";
  #state: GameState;
  #store = new SnapshotStore();
  #timer: ReturnType<typeof setTimeout> | undefined;
  #pace: number;

  constructor({ seats, seed, pace = 1 }: LocalOptions) {
    this.#pace = pace;
    this.#state = createGame(seats, seed);
    this.#publish();
  }

  subscribe = this.#store.subscribe;
  getSnapshot = this.#store.getSnapshot;

  send(action: Action) {
    const { acting } = this.#store.getSnapshot();
    if (acting) this.#apply(acting, action);
  }

  open() {
    this.#wakeBot();
  }

  close() {
    clearTimeout(this.#timer);
  }

  #apply(by: PlayerId, action: Action) {
    try {
      this.#state = applyAction(this.#state, by, action);
      this.#publish();
      this.#wakeBot();
    } catch (error) {
      if (!(error instanceof RuleError)) throw error;
      this.#store.update({ notice: { text: error.message } });
    }
  }

  #publish() {
    const waiting = actors(this.#state).map((id) => getPlayer(this.#state, id));
    const person = waiting.find((player) => !player.bot);
    const people = Object.values(this.#state.players).filter((player) => !player.bot);
    // A lone player always sees their own hand. People sharing a screen see the hand of whoever acts.
    const viewer = people.length === 1 ? people[0]!.id : (person?.id ?? null);
    this.#store.update({ view: viewFor(this.#state, viewer), acting: person?.id ?? null });
  }

  /** Lets the next bot act after a pause, if one is due. */
  #wakeBot() {
    clearTimeout(this.#timer);
    const bot = actors(this.#state).find((id) => getPlayer(this.#state, id).bot);
    if (!bot) return;
    const action = chooseAction(this.#state, bot);
    const delay = action.type === "step" ? BOT_DELAY.step : BOT_DELAY.other;
    this.#timer = setTimeout(() => this.#apply(bot, action), delay * this.#pace);
  }
}
