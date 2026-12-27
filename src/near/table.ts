import { CLOSE, CODE_ALPHABET, CODE_LENGTH, PING, PONG } from "../session/protocol";
import type { RoomData } from "../table/referee";
import { createRoom, Referee } from "../table/referee";
import type { NearLine } from "./line";

/** Where the table waits out a reload of the host's page. */
const KEPT = "viral-isolation:near-table";

/** The referee on the phone of whoever hosts. The others reach it over direct lines, without any server. */
export class NearTable {
  readonly code: string;
  #lines = new Set<NearLine>();
  #referee: Referee<NearLine>;
  #alarm: ReturnType<typeof setTimeout> | undefined;

  constructor(room = keptRoom() ?? createRoom(randomCode())) {
    this.code = room.lobby.code;
    this.#referee = new Referee<NearLine>(
      { lines: () => [...this.#lines], keep: (latest, alarmAt) => this.#keep(latest, alarmAt) },
      room,
    );
  }

  /** Lets somebody in who has a line to this phone. */
  admit(line: NearLine) {
    this.#lines.add(line);
    line.addEventListener("message", (event) => {
      const { data } = event as MessageEvent<string>;
      if (data === PING) line.send(PONG);
      else void this.#referee.hear(line, data);
    });
    line.addEventListener("close", () => {
      this.#lines.delete(line);
      void this.#referee.lose(line);
    });
  }

  /** Ends the table for everybody. */
  close() {
    sessionStorage.removeItem(KEPT);
    this.#referee.room = null;
    clearTimeout(this.#alarm);
    for (const line of this.#lines) line.close(CLOSE.notFound, "The host closed the table.");
  }

  #keep(room: RoomData, alarmAt: number) {
    clearTimeout(this.#alarm);
    if (Number.isFinite(alarmAt)) {
      this.#alarm = setTimeout(() => void this.#referee.alarm(), Math.max(0, alarmAt - Date.now()));
    }
    sessionStorage.setItem(KEPT, JSON.stringify(room));
  }
}

/** Whether this tab was hosting before it was reloaded. */
export const hasKeptTable = () => sessionStorage.getItem(KEPT) !== null;

/** Written by this very tab, so it needs no check. */
function keptRoom(): RoomData | null {
  const text = sessionStorage.getItem(KEPT);
  return text === null ? null : (JSON.parse(text) as RoomData);
}

const randomCode = () =>
  Array.from(
    crypto.getRandomValues(new Uint8Array(CODE_LENGTH)),
    (byte) => CODE_ALPHABET[byte % CODE_ALPHABET.length],
  ).join("");
