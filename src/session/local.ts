import type { Action, BotLevel, GameState, HouseRules, PlayerId, Seat } from "../engine";
import {
  actors,
  applyAction,
  chooseAction,
  createGame,
  getPlayer,
  isActive,
  rideBetween,
  RuleError,
  viewFor,
} from "../engine";
import type { Session } from "./session";
import { SnapshotStore } from "./session";
import type { Move } from "./setup";

/** Long enough to follow what a bot does, short enough not to bore. */
const BOT_DELAY = { step: 330, afterRoll: 1150, other: 900 };

export interface LocalOptions {
  seats: Seat[];
  seed: number;
  level?: BotLevel;
  rules?: HouseRules | undefined;
  /** Moves already made, to continue an earlier game. Throws `RuleError` if they do not fit the rules. */
  moves?: readonly Move[];
  /** Multiplies every pause a bot takes. Tests use 0. */
  pace?: number;
}

/** A whole game in one browser: people share the screen and bots fill the other seats. */
export class LocalSession implements Session {
  readonly mode = "local";
  #state: GameState;
  #store = new SnapshotStore();
  #timer: ReturnType<typeof setTimeout> | undefined;
  #pace: number;
  #level: BotLevel;
  #moves: Move[];
  /** The game before each step that may still be taken back. */
  #undo: GameState[] = [];
  /** Seconds the last ride takes, which the next bot waits out. */
  #ride = 0;
  #open = false;
  #held = false;

  constructor({ seats, seed, level = "sharp", rules, moves = [], pace = 1 }: LocalOptions) {
    this.#pace = pace;
    this.#level = level;
    this.#moves = [...moves];
    this.#state = moves.reduce(
      (state, { by, action }) => applyAction(state, by, action),
      createGame(seats, seed, rules),
    );
    this.#publish();
  }

  subscribe = this.#store.subscribe;
  getSnapshot = this.#store.getSnapshot;

  get moves(): readonly Move[] {
    return this.#moves;
  }

  setPace(pace: number) {
    this.#pace = pace;
  }

  send(action: Action) {
    const { acting } = this.#store.getSnapshot();
    if (acting) this.#apply(acting, action);
  }

  open() {
    this.#open = true;
    this.#wakeBot();
  }

  hold(on: boolean) {
    this.#held = on;
    this.#wakeBot();
  }

  /** Lets the bots play the rest at once. Only when no person has a turn left to take. */
  finish() {
    if (!this.canFinish) return;
    clearTimeout(this.#timer);
    let state = this.#state;
    while (state.phase.kind !== "over") {
      const by = actors(state)[0]!;
      const action = chooseAction(state, by, this.#level);
      state = applyAction(state, by, action);
      this.#moves.push({ by, action });
    }
    this.#state = state;
    this.#publish();
  }

  /** No person is left on the board, or none ever played, and the game still goes on. */
  get canFinish() {
    const waiting = Object.values(this.#state.players).some((player) => !player.bot && isActive(player));
    return this.#state.phase.kind !== "over" && !waiting;
  }

  get canUndo() {
    return this.#undo.length > 0;
  }

  undo() {
    const before = this.#undo.pop();
    if (!before) return;
    this.#state = before;
    this.#moves.pop();
    this.#publish();
  }

  close() {
    this.#open = false;
    clearTimeout(this.#timer);
  }

  #apply(by: PlayerId, action: Action) {
    try {
      const before = this.#state;
      this.#state = applyAction(before, by, action);
      this.#moves.push({ by, action });
      this.#ride = rideBetween(before, this.#state);
      if (isPlainStep(action, before, this.#state)) this.#undo.push(before);
      else this.#undo = [];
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
    if (!this.#open || this.#held) return;
    const bot = actors(this.#state).find((id) => getPlayer(this.#state, id).bot);
    if (!bot) return;
    const action = chooseAction(this.#state, bot, this.#level);
    // Rides take as long as they take, whatever the pace. Only tests skip them.
    const pause = pauseBefore(action, this.#state) * this.#pace + (this.#pace && this.#ride * 1000);
    this.#timer = setTimeout(() => this.#apply(bot, action), pause);
  }
}

function pauseBefore(action: Action, { phase }: GameState) {
  if (action.type !== "step") return BOT_DELAY.other;
  const first = phase.kind === "moving" && phase.trail.length === 1;
  return first ? BOT_DELAY.afterRoll : BOT_DELAY.step;
}

/** A step that told nobody anything new: no card, no dice, no event, and the walk goes on. */
const isPlainStep = (action: Action, before: GameState, after: GameState) =>
  action.type === "step" &&
  after.phase.kind === "moving" &&
  after.rng === before.rng &&
  after.nextLogId === before.nextLogId;
