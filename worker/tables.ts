import { DurableObject } from "cloudflare:workers";
import type { OpenTable } from "../src/session/protocol";

/** Rooms say goodbye themselves. This only clears up after one that could not. */
const FORGET_MS = 2 * 60 * 60 * 1000;
const MOST = 30;

/** The name of the only object of this kind. */
export const ALL_TABLES = "all";

type Row = { code: string; people: number; seats: number };

/** The one list of rooms that anybody may join. */
export class Tables extends DurableObject {
  #sql: SqlStorage;

  constructor(ctx: DurableObjectState, env: object) {
    super(ctx, env);
    this.#sql = ctx.storage.sql;
    this.#sql.exec(
      "CREATE TABLE IF NOT EXISTS tables (code TEXT PRIMARY KEY, people INTEGER, seats INTEGER, at INTEGER)",
    );
  }

  show({ code, people, seats }: OpenTable) {
    this.#sql.exec("INSERT OR REPLACE INTO tables VALUES (?, ?, ?, ?)", code, people, seats, Date.now());
  }

  hide(code: string) {
    this.#sql.exec("DELETE FROM tables WHERE code = ?", code);
  }

  /** Fullest first, because those start soonest. */
  list(): OpenTable[] {
    this.#sql.exec("DELETE FROM tables WHERE at < ?", Date.now() - FORGET_MS);
    return this.#sql
      .exec<Row>("SELECT code, people, seats FROM tables ORDER BY people DESC, at DESC LIMIT ?", MOST)
      .toArray();
  }
}
