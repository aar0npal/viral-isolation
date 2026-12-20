import type { Action, GameView, PlayerId } from "../engine";
import type { Shout, ShoutId } from "./shouts";

export interface SessionSnapshot {
  /** What the person at this screen may see. Null until the first state arrives. */
  view: GameView | null;
  /** The seat this screen may act for right now, or null while waiting. */
  acting: PlayerId | null;
  /** Shown once as a toast. A new object each time, so repeats still show. */
  notice: { text: string } | null;
  connected: boolean;
  /** The latest thing somebody called out, online only. */
  shout: Shout | null;
  /** Whom the others wait for, and when a bot moves for them. `at` is null while one does. Online only. */
  clock: { who: PlayerId; at: number | null } | null;
  /** Players whose line dropped, online only. */
  away: readonly PlayerId[];
  /** Who asked for another game, online only. */
  again: readonly PlayerId[];
  /** How many people look on, online only. */
  audience: number;
}

/** One interface for a local game and an online room. The game screen never knows which it has. */
export interface Session {
  mode: "local" | "online";
  /** Room code, online only. */
  code?: string;
  subscribe(listener: () => void): () => void;
  /** Must return the same object until something changes (for useSyncExternalStore). */
  getSnapshot(): SessionSnapshot;
  send(action: Action): void;
  /** Starts timers or the connection. Safe to call again after `close`. */
  open(): void;
  close(): void;
  /** Keeps the bots still while somebody reads. */
  hold?(on: boolean): void;
  /** Skips to the result, for people whose own game is over. */
  finish?(): void;
  readonly canFinish?: boolean;
  /** Takes back the last step, while nothing has come of it. */
  undo?(): void;
  readonly canUndo?: boolean;
  /** Asks whoever decides for another game. */
  askAgain?(): void;
  /** True for somebody who came too late to play. */
  readonly watching?: boolean;
  /** Calls something out to the others. */
  shout?(shout: ShoutId): void;
}

/** Tiny observable used by both session types. */
export class SnapshotStore {
  #snapshot: SessionSnapshot = {
    view: null,
    acting: null,
    notice: null,
    connected: true,
    shout: null,
    audience: 0,
    clock: null,
    away: [],
    again: [],
  };
  #listeners = new Set<() => void>();

  subscribe = (listener: () => void) => {
    this.#listeners.add(listener);
    return () => void this.#listeners.delete(listener);
  };

  getSnapshot = () => this.#snapshot;

  update(patch: Partial<SessionSnapshot>) {
    this.#snapshot = { ...this.#snapshot, ...patch };
    for (const listener of this.#listeners) listener();
  }
}
