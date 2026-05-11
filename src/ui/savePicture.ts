/** Opens the phone's share sheet with a picture, or downloads it where there is none. */
export async function savePicture(picture: Blob, name = "viral-isolation.png") {
  const file = new File([picture], name, { type: picture.type });
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
    // Closing the share sheet rejects. That is a choice, not an error.
    await navigator.share({ files: [file] }).catch(() => {});
    return;
  }
  const url = URL.createObjectURL(picture);
  const link = Object.assign(document.createElement("a"), { href: url, download: file.name });
  link.click();
  URL.revokeObjectURL(url);
}
