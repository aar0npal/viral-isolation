import type { Line } from "../table/referee";

/** Carries text to the other side, in order. A data channel between two phones, or a loop inside one. */
export interface Pipe {
  send(text: string): void;
  close(): void;
  onText: (text: string) => void;
  onEnd: () => void;
}

/** Some browsers refuse longer texts on a direct line. */
const PIECE = 16_000;
/** The first letter of a piece: more follows, this was the last one, or goodbye with a reason. */
const MORE = "+";
const LAST = ".";
const BYE = "!";

/** Looks like a WebSocket to a session, and like a line to the referee. */
export class NearLine extends EventTarget implements Line {
  readyState: number = WebSocket.OPEN;
  #pipe: Pipe;
  #pieces = "";
  #tie: unknown = null;

  constructor(pipe: Pipe) {
    super();
    this.#pipe = pipe;
    pipe.onText = (text) => this.#receive(text);
    pipe.onEnd = () => this.#end(1006, "");
  }

  send(data: string) {
    if (this.readyState !== WebSocket.OPEN) return;
    let rest = data;
    for (; rest.length > PIECE; rest = rest.slice(PIECE)) this.#pipe.send(MORE + rest.slice(0, PIECE));
    this.#pipe.send(LAST + rest);
  }

  close(code = 1000, reason = "") {
    if (this.readyState !== WebSocket.OPEN) return;
    this.#pipe.send(BYE + JSON.stringify([code, reason]));
    this.#pipe.close();
    this.#end(code, reason);
  }

  serializeAttachment(tie: unknown) {
    this.#tie = tie;
  }
  deserializeAttachment() {
    return this.#tie;
  }

  #receive(text: string) {
    const [kind, rest] = [text[0], text.slice(1)];
    if (kind === BYE) {
      const [code, reason] = JSON.parse(rest) as [number, string];
      return this.#end(code, reason);
    }
    this.#pieces += rest;
    if (kind === MORE) return;
    const data = this.#pieces;
    this.#pieces = "";
    this.dispatchEvent(new MessageEvent("message", { data }));
  }

  #end(code: number, reason: string) {
    if (this.readyState !== WebSocket.OPEN) return;
    this.readyState = WebSocket.CLOSED;
    this.dispatchEvent(Object.assign(new Event("close"), { code, reason }));
  }
}

/** Both ends of a line inside this browser, for whoever hosts and plays. */
export function loop(): [NearLine, NearLine] {
  const [a, b] = [looseEnd(), looseEnd()];
  // Later, as over a real line: a session must not hear the answer before it has finished asking.
  a.send = (text) => queueMicrotask(() => b.onText(text));
  b.send = (text) => queueMicrotask(() => a.onText(text));
  return [new NearLine(a), new NearLine(b)];
}

const looseEnd = (): Pipe => ({ send: () => {}, close: () => {}, onText: () => {}, onEnd: () => {} });
