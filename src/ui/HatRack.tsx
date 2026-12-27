import { useState } from "react";
import type { Hat } from "../scene/hats";
import { HATS } from "../scene/hats";
import { MEDALS } from "../session/medals";
import { ownedHats } from "../session/wardrobe";
import { Icon } from "./Icon";

interface HatRackProps {
  chosen: string | undefined;
  onChoose: (hat: string | undefined) => void;
}

/** Hats to wear. A locked one says which medal opens it. */
export function HatRack({ chosen, onChoose }: HatRackProps) {
  const [owned] = useState(ownedHats);
  const [asked, setAsked] = useState<Hat | null>(null);
  const medal = MEDALS.find((other) => other.id === asked?.medal);
  const reason = medal ? `Win the medal “${medal.name}”: ${medal.about.toLowerCase()}` : asked?.secret;

  return (
    <div className="grid gap-2">
      <h2 className="text-bone/75 text-lg leading-none font-semibold">Hat</h2>
      <ul aria-label="Hats" className="flex flex-wrap gap-1.5">
        {[undefined, ...owned, ...HATS.filter((hat) => !owned.includes(hat))].map((hat) => {
          const locked = hat !== undefined && !owned.includes(hat);
          return (
            <li key={hat?.id ?? "none"}>
              <button
                type="button"
                aria-pressed={chosen === hat?.id}
                onClick={() => {
                  setAsked(locked ? hat : null);
                  if (!locked) onChoose(hat?.id);
                }}
                className={`flex min-h-11 items-center gap-1.5 rounded-md border-2 px-3 text-lg font-semibold whitespace-nowrap transition-colors ${chosen === hat?.id ? "border-gate bg-slate" : "bg-ink hover:bg-slate border-black"} ${locked ? "text-fog" : ""}`}
              >
                {locked && <Icon name="lock" className="size-5" />}
                {hat?.name ?? "No hat"}
                {locked && <span className="sr-only">, locked</span>}
              </button>
            </li>
          );
        })}
      </ul>
      <p aria-live="polite" className="text-bone/75 min-h-6 leading-tight">
        {reason ? `Locked. ${reason}` : "Medals unlock more hats."}
      </p>
    </div>
  );
}
