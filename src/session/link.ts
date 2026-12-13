import * as z from "zod";
import { isFullCast } from "./cast";
import type { SavedGame } from "./setup";
import { savedSchema, setupSchema } from "./setup";

/** Far more than any real game needs, so a hostile link cannot unpack into something huge. */
const MOST_CHARACTERS = 400_000;

/** A whole game as text short enough for a link: the setup and every move, squeezed. */
export const packGame = ({ seats, seed, level, rules, moves }: SavedGame) => pack({ seats, seed, level, rules, moves });

/** Null when the link is damaged, or was never a game. */
export const unpackGame = (packed: string) => unpack(packed, savedSchema);

const challengeSchema = setupSchema
  .omit({ daily: true, chapter: true })
  .extend({
    /** The sender's name and how it went for them. */
    from: z.string().max(40),
    won: z.boolean(),
    rounds: z.number().int().positive(),
  })
  .refine(isFullCast);
export type Challenge = z.infer<typeof challengeSchema>;

/** The same village, cast and dice for a friend, with a result to beat. */
export const packChallenge = ({ seats, seed, level, rules, from, won, rounds }: Challenge) =>
  pack({ seats, seed, level, rules, from, won, rounds });

export const unpackChallenge = (packed: string) => unpack(packed, challengeSchema);

async function pack(value: unknown): Promise<string> {
  const squeezed = new Blob([JSON.stringify(value)]).stream().pipeThrough(new CompressionStream("deflate-raw"));
  const bytes = new Uint8Array(await new Response(squeezed).arrayBuffer());
  return bytes.toBase64({ alphabet: "base64url", omitPadding: true });
}

async function unpack<T>(packed: string, schema: z.ZodType<T>): Promise<T | null> {
  try {
    const bytes = Uint8Array.fromBase64(packed, { alphabet: "base64url" });
    const stream = new Blob([bytes])
      .stream()
      .pipeThrough(new DecompressionStream("deflate-raw"))
      .pipeThrough(new TextDecoderStream());
    let text = "";
    for await (const part of stream) {
      text += part;
      if (text.length > MOST_CHARACTERS) return null;
    }
    return schema.parse(JSON.parse(text));
  } catch {
    return null;
  }
}
