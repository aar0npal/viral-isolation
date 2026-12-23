import { useState } from "react";
import type { Seat } from "../engine";
import { HatRack } from "../ui/HatRack";
import { portraitSrc } from "../ui/Portrait";
import { Segmented } from "../ui/Segmented";
import { CHARACTERS } from "../session/characters";

interface WardrobeProps {
  seat: Pick<Seat, "role" | "look" | "hat">;
  onLook: (look: number) => void;
  onHat: (hat: string | undefined) => void;
}

/** Every character of one side, and the hats. */
export function Wardrobe({ seat, onLook, onHat }: WardrobeProps) {
  const [rack, setRack] = useState<"characters" | "hats">("characters");
  return (
    <div className="grid min-h-33 content-start gap-2 wide:min-h-0">
      <Segmented
        label="Wardrobe"
        value={rack}
        options={[
          { value: "characters", label: "Character" },
          { value: "hats", label: "Hat" },
        ]}
        onChange={setRack}
      />
      {rack === "characters" ? (
        <ul className="grid grid-cols-8 gap-1 wide:grid-cols-4 wide:gap-2" aria-label="Characters">
          {CHARACTERS[seat.role].map((option, i) => (
            <li key={option.title}>
              <button
                type="button"
                aria-label={option.title}
                aria-pressed={seat.look === i + 1}
                onClick={() => onLook(i + 1)}
                className={`grid aspect-square w-full place-items-center rounded-md border-2 transition-colors ${seat.look === i + 1 ? "border-gate bg-slate" : "hover:bg-slate border-transparent"}`}
              >
                <img src={portraitSrc(seat.role, i + 1)} alt="" className="w-full max-w-20" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <HatRack chosen={seat.hat} onChoose={onHat} />
      )}
    </div>
  );
}
