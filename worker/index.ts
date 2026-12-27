import * as z from "zod";
import { CODE_ALPHABET, CODE_LENGTH, ROOM_CODE } from "../src/session/protocol";
import { moveSchema } from "../src/session/setup";
import type { DailyCount } from "./daily";
import { deliver } from "./feedback";
import { isToday, judge } from "./judge";
import { invitation } from "./preview";
import type { Room } from "./room";
import type { Tables } from "./tables";
import { ALL_TABLES } from "./tables";

export { DailyCount } from "./daily";
export { Room } from "./room";
export { Tables } from "./tables";

export interface Env {
  ASSETS: Fetcher;
  ROOM: DurableObjectNamespace<Room>;
  NEW_ROOMS: RateLimit;
  DAILY: DurableObjectNamespace<DailyCount>;
  COUNTED_GAMES: RateLimit;
  TABLES: DurableObjectNamespace<Tables>;
  FEEDBACK: RateLimit;
  ALL_FEEDBACK: RateLimit;
  /** Missing at home, where nobody reads feedback. */
  DISCORD_WEBHOOK?: string;
  TURNSTILE_SECRET?: string;
}

const problem = (status: number, error: string) => Response.json({ error }, { status });

function randomCode(): string {
  // 256 is a multiple of the 32-letter alphabet, so every letter is equally likely.
  const bytes = crypto.getRandomValues(new Uint8Array(CODE_LENGTH));
  return Array.from(bytes, (byte) => CODE_ALPHABET[byte % CODE_ALPHABET.length]).join("");
}

/** False when this visitor asks too often. */
async function mayPass(request: Request, limiter: RateLimit): Promise<boolean> {
  const visitor = request.headers.get("CF-Connecting-IP") ?? "unknown";
  return (await limiter.limit({ key: visitor })).success;
}

async function createRoom(request: Request, env: Env): Promise<Response> {
  if (!(await mayPass(request, env.NEW_ROOMS)))
    return problem(429, "Too many new rooms. Wait a minute, then try again.");
  try {
    for (let attempt = 0; attempt < 10; attempt++) {
      const code = randomCode();
      if (await env.ROOM.getByName(code).create(code)) return Response.json({ code }, { status: 201 });
    }
  } catch (error) {
    // Most likely the daily storage limit.
    console.error("Could not open a room.", error);
  }
  return problem(503, "No free room codes. Try again.");
}

/** The first daily game this server counted. */
const FIRST_DAY = "2026-12-01";
/** Far more than any real game needs. */
const MOST_BYTES = 200_000;
const finishedGame = z.object({ moves: z.array(moveSchema).max(3000) });

async function daily(request: Request, env: Env, day: string): Promise<Response> {
  const count = env.DAILY.getByName(day);
  if (request.method === "GET") {
    if (day < FIRST_DAY || (day > new Date().toISOString() && !isToday(day, Date.now())))
      return problem(404, "Nobody has played that day.");
    return Response.json(await count.stats());
  }
  if (request.method !== "POST") return problem(405, "Use GET or POST.");
  if (!isToday(day, Date.now())) return problem(409, "That day is over.");
  if (Number(request.headers.get("Content-Length") ?? Infinity) > MOST_BYTES)
    return problem(413, "That game is too long.");
  if (!(await mayPass(request, env.COUNTED_GAMES))) return problem(429, "Too many games. Wait a minute.");
  const game = finishedGame.safeParse(await request.json().catch(() => null));
  const verdict = game.success ? judge(day, game.data.moves) : null;
  if (!verdict) return problem(422, "That is not a finished daily game.");
  return Response.json(await count.add(verdict), { status: 201 });
}

async function feedback(request: Request, env: Env): Promise<Response> {
  if (request.method !== "POST") return problem(405, "Use POST to send feedback.");
  const { DISCORD_WEBHOOK: webhook, TURNSTILE_SECRET: secret } = env;
  if (!webhook || !secret) return problem(503, "This server does not take feedback.");
  // One visitor cannot flood the channel, and neither can many at once.
  if (!(await mayPass(request, env.FEEDBACK)) || !(await env.ALL_FEEDBACK.limit({ key: "all" })).success)
    return problem(429, "Too many messages. Wait a minute, then try again.");
  const { status, error } = await deliver(request, { webhook, secret, hostname: new URL(request.url).hostname });
  return error ? problem(status, error) : Response.json({}, { status });
}

const set = (value: string) => ({ element: (tag: Element) => void tag.setAttribute("content", value) });

/** The app, with link previews that fit the page. Chats want full addresses for pictures. */
async function page(request: Request, env: Env): Promise<Response> {
  const { origin, pathname } = new URL(request.url);
  const response = await env.ASSETS.fetch(request);
  if (!response.headers.get("Content-Type")?.startsWith("text/html")) return response;
  const words = invitation(pathname);
  const rewriter = new HTMLRewriter().on('meta[property="og:image"]', set(`${origin}/preview.jpg`));
  if (words) {
    rewriter.on('meta[property="og:title"]', set(words.title)).on('meta[property="og:description"]', set(words.text));
  }
  return rewriter.transform(response);
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (!pathname.startsWith("/api/")) return page(request, env);
    if (pathname === "/api/rooms") {
      return request.method === "POST" ? createRoom(request, env) : problem(405, "Use POST to create a room.");
    }
    if (pathname === "/api/tables") return Response.json(await env.TABLES.getByName(ALL_TABLES).list());
    if (pathname === "/api/feedback") return feedback(request, env);
    const day = /^\/api\/daily\/(\d{4}-\d\d-\d\d)$/.exec(pathname)?.[1];
    if (day) return daily(request, env, day);
    const code = /^\/api\/rooms\/([^/]+)\/ws$/.exec(pathname)?.[1]?.toUpperCase();
    if (!code) return problem(404, "Not found.");
    if (!ROOM_CODE.test(code)) return problem(400, "That is not a room code.");
    if (request.headers.get("Upgrade") !== "websocket") return problem(426, "Connect with a WebSocket.");
    return env.ROOM.getByName(code).fetch(request);
  },
} satisfies ExportedHandler<Env>;
