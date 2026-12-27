import type { OpenTable } from "./protocol";

/** What the menu needs to know about online rooms, without loading the game itself. */

const SEAT = "viral-isolation:seat:";
export const tokenKey = (code: string) => SEAT + code;

/** The room this tab still holds a seat in, if any. */
export function heldRoom(): string | null {
  for (let i = 0; i < sessionStorage.length; i++) {
    const key = sessionStorage.key(i);
    if (key?.startsWith(SEAT)) return key.slice(SEAT.length);
  }
  return null;
}

/** Asks the server for a new room and returns its code. */
export async function createRoom(): Promise<string> {
  const response = await fetch("/api/rooms", { method: "POST" }).catch(() => null);
  if (response?.status === 429) throw new Error("Too many new rooms. Wait a minute, then try again.");
  if (response?.status === 503) throw new Error("Online play is full for now. Try again later, or play against bots.");
  if (!response?.ok) throw new Error("Could not reach the server. Check your connection and try again.");
  return ((await response.json()) as { code: string }).code;
}

/** The rooms that anybody may join. Null when the server cannot say. */
export async function loadTables(signal: AbortSignal): Promise<OpenTable[] | null> {
  try {
    const response = await fetch("/api/tables", { signal });
    return response.ok ? ((await response.json()) as OpenTable[]) : null;
  } catch {
    return null;
  }
}
