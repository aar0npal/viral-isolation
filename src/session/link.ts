import type { SavedGame } from "./save";
import { savedSchema } from "./save";

/** Far more than any real game needs, so a hostile link cannot unpack into something huge. */
const MOST_CHARACTERS = 400_000;

/** A whole game as text short enough for a link: the setup and every move, squeezed. */
export async function packGame({ seats, seed, level, moves }: SavedGame): Promise<string> {
  const text = JSON.stringify({ seats, seed, level, moves });
  const squeezed = new Blob([text]).stream().pipeThrough(new CompressionStream("deflate-raw"));
  const bytes = new Uint8Array(await new Response(squeezed).arrayBuffer());
  return bytes.toBase64({ alphabet: "base64url", omitPadding: true });
}

/** Null when the link is damaged, or was never a game. */
export async function unpackGame(packed: string): Promise<SavedGame | null> {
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
    return savedSchema.parse(JSON.parse(text));
  } catch {
    return null;
  }
}
