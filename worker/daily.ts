import { DurableObject } from "cloudflare:workers";
import type { DailyStats } from "../src/session/protocol";
import type { Verdict } from "./judge";

type Row = { won: number; rounds: number; games: number };

/** Counts how one day's game went for everybody. It keeps numbers only, never who played. */
export class DailyCount extends DurableObject {
  #sql: SqlStorage;

  constructor(ctx: DurableObjectState, env: object) {
    super(ctx, env);
    this.#sql = ctx.storage.sql;
    this.#sql.exec(
      "CREATE TABLE IF NOT EXISTS results (won INTEGER, rounds INTEGER, games INTEGER, PRIMARY KEY (won, rounds))",
    );
  }

  add({ won, rounds }: Verdict): DailyStats {
    this.#sql.exec(
      "INSERT INTO results VALUES (?, ?, 1) ON CONFLICT (won, rounds) DO UPDATE SET games = games + 1",
      Number(won),
      rounds,
    );
    return this.stats();
  }

  stats(): DailyStats {
    const rows = this.#sql.exec<Row>("SELECT won, rounds, games FROM results ORDER BY rounds").toArray();
    const wins = rows.filter((row) => row.won === 1).map(({ rounds, games }) => ({ rounds, games }));
    return { played: rows.reduce((sum, row) => sum + row.games, 0), wins };
  }
}
