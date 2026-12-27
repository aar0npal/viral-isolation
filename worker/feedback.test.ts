import { afterEach, expect, spyOn, test } from "bun:test";
import { deliver, noteFor } from "./feedback";

const POST = { webhook: "https://discord.test/hook", secret: "s", hostname: "game.test" };
const LETTER = { topic: "idea", text: "Let the Viral swim across the river.", name: "Mara", maker: true, token: "t" };

let spy: ReturnType<typeof spyOn<typeof globalThis, "fetch">> | undefined;
afterEach(() => spy?.mockRestore());

/** Answers for Turnstile and for Discord, and keeps what Discord got. */
function world({
  person = { success: true, action: "feedback", hostname: "game.test" } as object,
  discord = 200,
} = {}) {
  const sent: unknown[] = [];
  spy = spyOn(globalThis, "fetch").mockImplementation((async (url: string, init: RequestInit) => {
    if (url.includes("siteverify")) return Response.json(person);
    sent.push(JSON.parse(init.body as string));
    return new Response("{}", { status: discord });
  }) as typeof fetch);
  return sent;
}

const send = (letter: object) => {
  const body = JSON.stringify(letter);
  return deliver(
    new Request("https://game.test/api/feedback", {
      method: "POST",
      body,
      headers: { "Content-Length": `${new TextEncoder().encode(body).length}` },
    }),
    POST,
  );
};

test("passes a letter on, without any way to ping people", async () => {
  const sent = world();
  expect(await send(LETTER)).toEqual({ status: 201 });
  expect(sent).toHaveLength(1);
  expect(sent[0]).toMatchObject({
    allowed_mentions: { parse: [] },
    embeds: [{ title: "Idea", description: LETTER.text, author: { name: "Mara" } }],
  });
});

test("stops whatever a person did not send", async () => {
  for (const person of [
    { success: false },
    { success: true, action: "login", hostname: "game.test" },
    { success: true, action: "feedback", hostname: "evil.test" },
  ]) {
    const sent = world({ person });
    expect((await send(LETTER)).status).toBe(403);
    expect(sent).toHaveLength(0);
    spy!.mockRestore();
  }
});

test("a filled trap looks like success, and goes nowhere", async () => {
  const sent = world();
  expect(await send({ ...LETTER, website: "https://spam.test" })).toEqual({ status: 201 });
  expect(sent).toHaveLength(0);
});

test("stops insults, links, letters without a token and huge ones", async () => {
  const sent = world();
  expect(await send({ ...LETTER, text: "This is a shit game, honestly." })).toMatchObject({ status: 422 });
  expect(await send({ ...LETTER, text: "Look at www.example.com now." })).toMatchObject({ status: 422 });
  expect((await send({ ...LETTER, token: undefined })).status).toBe(422);
  expect((await send({ ...LETTER, text: "word ".repeat(3000) })).status).toBe(413);
  expect(sent).toHaveLength(0);
});

test("says so when Discord does not take it", async () => {
  spyOn(console, "error").mockImplementation(() => {});
  world({ discord: 429 });
  expect((await send(LETTER)).status).toBe(502);
});

test("somebody without a name still has one", () => {
  expect(noteFor({ topic: "bug", text: "x", name: "", maker: false }).embeds[0]).toMatchObject({
    author: { name: "Somebody" },
  });
});
