/** Opens the phone's share sheet, or copies the text where there is none. True when the text was copied. */
export async function share(text: string, url: string): Promise<boolean> {
  try {
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      await navigator.share({ text, url });
      return false;
    }
    return await copy(`${text}\n${url}`);
  } catch {
    // Closing the share sheet also lands here.
    return false;
  }
}

/** Browsers keep the clipboard from pages without https, such as a game hosted at home. The old way still works there. */
async function copy(text: string): Promise<boolean> {
  if (isSecureContext) {
    await navigator.clipboard.writeText(text);
    return true;
  }
  const field = Object.assign(document.createElement("textarea"), { value: text });
  document.body.append(field);
  field.select();
  const copied = document.execCommand("copy");
  field.remove();
  return copied;
}
