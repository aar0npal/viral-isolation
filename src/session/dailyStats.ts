import type { DailyStats } from "./protocol";
import type { Move } from "./setup";

const at = (day: string) => `/api/daily/${day}`;

/** Adds a finished game to the count. The server plays the moves again, so only real results count. */
export function countGame(day: string, moves: readonly Move[]) {
  const body = JSON.stringify({ moves });
  // The game went fine without the server, so nobody needs to hear about a lost line.
  fetch(at(day), { method: "POST", body, headers: { "Content-Type": "application/json" }, keepalive: true }).catch(
    () => {},
  );
}

/** Null when the server cannot say. */
export async function loadStats(day: string, signal: AbortSignal): Promise<DailyStats | null> {
  try {
    const response = await fetch(at(day), { signal });
    return response.ok ? ((await response.json()) as DailyStats) : null;
  } catch {
    return null;
  }
}
