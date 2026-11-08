import { useEffect, useState } from "react";
import { SECRETS } from "../scene/hidden";
import { useSettings } from "../ui/settings";

const SHOWN_MS = 3000;

/** Counts the secrets of the village, whenever a new one turns up. */
export function SecretFound() {
  const { secrets } = useSettings();
  const [told, setTold] = useState(secrets.length);
  useEffect(() => {
    if (told === secrets.length) return;
    const timer = setTimeout(() => setTold(secrets.length), SHOWN_MS);
    return () => clearTimeout(timer);
  }, [told, secrets.length]);
  const found = SECRETS.find(({ id }) => id === secrets.at(-1));
  return (
    <output className="pointer-events-none absolute inset-x-0 top-[18%] flex justify-center px-4">
      {told !== secrets.length && found && (
        <span className="animate-rise bg-event shadow-ink rounded-md border-2 border-black px-4 py-1.5 text-center text-white">
          <span className="block text-lg leading-tight">
            Secret {secrets.length} of {SECRETS.length}
          </span>
          <strong className="block text-2xl leading-tight">{found.name}</strong>
        </span>
      )}
    </output>
  );
}
