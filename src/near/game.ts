import type { Road } from "../session/online";
import { OnlineSession } from "../session/online";
import type { NearLine } from "./line";
import { loop } from "./line";
import { NearTable } from "./table";

/** A game with people in the same room, over direct lines. */
export interface NearGame {
  session: OnlineSession;
  /** Only for the host, who has the table on their phone. */
  table: NearTable | null;
}

/** Kept outside the page: nobody can dial again without a new scan, so a wrong tap must not end the game. */
let current: NearGame | null = null;
export const currentGame = () => current;

/** Puts a table on this phone, or finds the one from before a reload, and sits down at it. */
export function host(name: string): NearGame {
  const table = new NearTable();
  const dial = () => {
    const [mine, theirs] = loop();
    table.admit(theirs);
    return mine;
  };
  return sitDown(table.code, name, dial, table);
}

/** Sits down at somebody else's table. */
export function join(code: string, name: string, line: NearLine): NearGame {
  let fresh: NearLine | null = line;
  const dial = () => {
    const once = fresh;
    fresh = null;
    return once;
  };
  return sitDown(code, name, dial, null);
}

/** Gives up the seat. A host takes the table along. */
export function leave() {
  current?.session.leave();
  current?.table?.close();
  current = null;
}

/** Lets go of a line that is gone, but keeps the seat for the next scan. */
export function hangUp() {
  current?.session.close();
  current = null;
}

function sitDown(code: string, name: string, dial: () => NearLine | null, table: NearTable | null): NearGame {
  // A session uses only what a line and a WebSocket have in common.
  const road: Road = { dial: () => dial() as WebSocket | null, token: seatToken(code) };
  const session = new OnlineSession(code, name, road);
  session.open();
  current = { session, table };
  return current;
}

/** The last seat near somebody. Scanning a code often opens a new tab, so every tab knows it. */
const SEAT = "viral-isolation:near-seat";

const seatToken = (code: string): Road["token"] => ({
  get: () => {
    const [room, token] = localStorage.getItem(SEAT)?.split(" ") ?? [];
    return room === code && token ? token : null;
  },
  set: (token) => localStorage.setItem(SEAT, `${code} ${token}`),
  clear: () => localStorage.removeItem(SEAT),
});
