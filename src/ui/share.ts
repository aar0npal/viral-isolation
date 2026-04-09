/** Opens the phone's share sheet, or copies the text where there is none. True when the text was copied. */
export async function share(text: string, url: string): Promise<boolean> {
  try {
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      await navigator.share({ text, url });
      return false;
    }
    await navigator.clipboard.writeText(`${text}\n${url}`);
    return true;
  } catch {
    // Closing the share sheet also lands here.
    return false;
  }
}
