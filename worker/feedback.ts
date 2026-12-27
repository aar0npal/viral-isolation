import type { Feedback } from "../src/changes/feedback";
import { letterSchema, TOPICS, TURNSTILE_ACTION } from "../src/changes/feedback";
import * as z from "zod";

const VERIFY = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const PATIENCE_MS = 10_000;
/** A long message and a token, in letters of up to four bytes. */
const MOST_BYTES = 8000;

const COLORS: Record<Feedback["topic"], number> = { rules: 0xd8cf3a, bug: 0xc4161c, idea: 0x6fe04f, other: 0x9fd0e0 };

interface Outcome {
  status: number;
  error?: string;
}

export interface Post {
  webhook: string;
  secret: string;
  /** Where the site runs. A token from any other place is worth nothing. */
  hostname: string;
}

/** What Discord shows. Whatever somebody writes, it cannot ping anyone. */
export function noteFor({ topic, text, name, maker }: Feedback) {
  return {
    username: "Viral Isolation",
    allowed_mentions: { parse: [] },
    embeds: [
      {
        title: TOPICS[topic],
        description: text,
        color: COLORS[topic],
        author: { name: name || "Somebody" },
        ...(maker && { footer: { text: "Says they helped to make the box" } }),
      },
    ],
  };
}

const verdictSchema = z.object({
  success: z.boolean(),
  action: z.string().optional(),
  hostname: z.string().optional(),
});

async function isPerson(token: string, { secret, hostname }: Post): Promise<boolean> {
  const response = await fetch(VERIFY, {
    method: "POST",
    body: new URLSearchParams({ secret, response: token }),
    signal: AbortSignal.timeout(PATIENCE_MS),
  });
  const verdict = verdictSchema.safeParse(await response.json());
  if (!verdict.success) return false;
  const { success, action, hostname: from } = verdict.data;
  return success && action === TURNSTILE_ACTION && from === hostname;
}

/** Checks a letter and passes it on to Discord. Nothing is kept here. */
export async function deliver(request: Request, post: Post): Promise<Outcome> {
  if (Number(request.headers.get("Content-Length") ?? Infinity) > MOST_BYTES)
    return { status: 413, error: "That is too long." };
  const letter = letterSchema.safeParse(await request.json().catch(() => null));
  if (!letter.success) return { status: 422, error: letter.error.issues[0]!.message };
  const { token, website, ...feedback } = letter.data;
  // Let the script believe that it worked, so it does not try harder.
  if (website) return { status: 201 };
  try {
    if (!(await isPerson(token, post)))
      return { status: 403, error: "We could not tell that you are a person. Try again." };
    const response = await fetch(`${post.webhook}?wait=true`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(noteFor(feedback)),
      signal: AbortSignal.timeout(PATIENCE_MS),
    });
    if (response.ok) return { status: 201 };
    console.error("Discord did not take the feedback.", response.status);
  } catch (error) {
    // The message of a failed fetch may name the address, which is a secret.
    console.error("Could not pass on the feedback.", error instanceof Error ? error.name : "");
  }
  return { status: 502, error: "Your message did not get through. Try again in a minute." };
}
