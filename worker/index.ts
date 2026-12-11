import { CODE_ALPHABET, CODE_LENGTH, ROOM_CODE } from "../src/session/protocol";
import type { Room } from "./room";

export { Room } from "./room";

export interface Env {
  ROOM: DurableObjectNamespace<Room>;
  NEW_ROOMS: RateLimit;
}

const problem = (status: number, error: string) => Response.json({ error }, { status });

function randomCode(): string {
  // 256 is a multiple of the 32-letter alphabet, so every letter is equally likely.
  const bytes = crypto.getRandomValues(new Uint8Array(CODE_LENGTH));
  return Array.from(bytes, (byte) => CODE_ALPHABET[byte % CODE_ALPHABET.length]).join("");
}

async function createRoom(request: Request, env: Env): Promise<Response> {
  const visitor = request.headers.get("CF-Connecting-IP") ?? "unknown";
  const { success } = await env.NEW_ROOMS.limit({ key: visitor });
  if (!success) return problem(429, "Too many new rooms. Wait a minute, then try again.");
  for (let attempt = 0; attempt < 10; attempt++) {
    const code = randomCode();
    if (await env.ROOM.getByName(code).create(code)) return Response.json({ code }, { status: 201 });
  }
  return problem(503, "No free room codes. Try again.");
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === "/api/rooms") {
      return request.method === "POST" ? createRoom(request, env) : problem(405, "Use POST to create a room.");
    }
    const code = /^\/api\/rooms\/([^/]+)\/ws$/.exec(pathname)?.[1]?.toUpperCase();
    if (!code) return problem(404, "Not found.");
    if (!ROOM_CODE.test(code)) return problem(400, "That is not a room code.");
    if (request.headers.get("Upgrade") !== "websocket") return problem(426, "Connect with a WebSocket.");
    return env.ROOM.getByName(code).fetch(request);
  },
} satisfies ExportedHandler<Env>;
