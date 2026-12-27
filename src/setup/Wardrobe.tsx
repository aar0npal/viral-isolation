import type { Seat } from "../engine";
import { CHARACTERS } from "../session/characters";
import { HatRack } from "../ui/HatRack";
import { portraitSrc } from "../ui/Portrait";

interface WardrobeProps {
  seat: Pick<Seat, "role" | "look" | "hat">;
  onLook: (look: number) => void;
  onHat: (hat: string | undefined) => void;
}

/** Every character of one side, and the hats. */
export const Wardrobe = ({ seat, onLook, onHat }: WardrobeProps) => (
  <>
    <ul className="grid grid-cols-4 gap-1.5" aria-label="Characters">
      {CHARACTERS[seat.role].map((option, i) => (
        <li key={option.title}>
          <button
            type="button"
            aria-label={option.title}
            aria-pressed={seat.look === i + 1}
            onClick={() => onLook(i + 1)}
            className={`grid w-full place-items-center rounded-md border-2 py-0.5 transition-colors ${seat.look === i + 1 ? "border-gate bg-slate" : "hover:bg-slate bg-ink border-black"}`}
          >
            <img src={portraitSrc(seat.role, i + 1)} alt="" className="size-14 wide:size-18" />
          </button>
        </li>
      ))}
    </ul>
    <HatRack chosen={seat.hat} onChoose={onHat} />
  </>
);
