import type { RefObject } from "react";
import { useState } from "react";
import { sfx } from "../audio/audio";
import type { Shutter } from "../scene/Shutter";
import { Button } from "../ui/Button";
import { Icon } from "../ui/Icon";
import { useShortcut } from "../ui/useShortcut";

async function save(photo: Blob) {
  const file = new File([photo], "viral-isolation.png", { type: photo.type });
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
    // Closing the share sheet rejects. That is a choice, not an error.
    await navigator.share({ files: [file] }).catch(() => {});
    return;
  }
  const url = URL.createObjectURL(photo);
  const link = Object.assign(document.createElement("a"), { href: url, download: file.name });
  link.click();
  URL.revokeObjectURL(url);
}

/** Everything but the village steps aside. Drag to frame the picture. */
export function PhotoMode({ camera, onClose }: { camera: RefObject<Shutter | null>; onClose: () => void }) {
  const [flash, setFlash] = useState(0);
  const shoot = async () => {
    sfx.play("card");
    setFlash((n) => n + 1);
    const photo = await camera.current?.shoot();
    if (photo) await save(photo);
  };
  useShortcut("escape", onClose);
  return (
    <>
      {flash > 0 && (
        <div key={flash} aria-hidden className="animate-flash pointer-events-none absolute inset-0 bg-white" />
      )}
      <div className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-4 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <button
          type="button"
          aria-label="Take a picture"
          onClick={() => void shoot()}
          className="bg-blood shadow-ink grid size-18 place-items-center rounded-full border-3 border-black text-white transition-transform active:scale-95"
        >
          <Icon name="camera" className="size-8" />
        </button>
        <Button className="absolute right-5" onClick={onClose}>
          Done
        </Button>
      </div>
    </>
  );
}
