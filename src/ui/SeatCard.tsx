import type { ReactNode } from "react";
import { lookTitle } from "../scene/people";
import { Button } from "./Button";
import { portraitSrc } from "./Portrait";

export interface SeatInfo {
  name: string;
  role: "survivor" | "viral";
  look: number;
}

interface SeatCardProps {
  seat: SeatInfo;
  editable: boolean;
  /** Looks already worn by someone else on the same side. */
  taken: readonly number[];
  onChange: (change: Partial<Pick<SeatInfo, "name" | "look">>) => void;
  children?: ReactNode;
}

/** One chair at the table: portrait, name, and whatever controls the page adds. */
export function SeatCard({ seat, editable, taken, onChange, children }: SeatCardProps) {
  const count = seat.role === "viral" ? 2 : 8;
  const turn = (by: 1 | -1) => {
    let look = seat.look;
    do look = ((look - 1 + by + count) % count) + 1;
    while (taken.includes(look) && look !== seat.look);
    onChange({ look });
  };
  return (
    <li
      className={`shadow-ink grid content-start gap-2 rounded-lg border-2 border-black p-3 text-center ${seat.role === "viral" ? "bg-moss" : "bg-slate"}`}
    >
      <div className="flex items-center justify-center gap-1.5">
        {editable && (
          <Button className="min-w-11 px-0" aria-label="Previous character" onClick={() => turn(-1)}>
            ‹
          </Button>
        )}
        <img src={portraitSrc(seat.role, seat.look)} alt={lookTitle(seat.role, seat.look)} className="size-20" />
        {editable && (
          <Button className="min-w-11 px-0" aria-label="Next character" onClick={() => turn(1)}>
            ›
          </Button>
        )}
      </div>
      <p className="text-bone/75 text-base">{lookTitle(seat.role, seat.look)}</p>
      {editable ? (
        <input
          aria-label="Name"
          value={seat.name}
          maxLength={16}
          onChange={(event) => onChange({ name: event.target.value })}
          className="bg-ink min-h-11 w-full rounded-md border-2 border-black px-3 text-center text-xl"
        />
      ) : (
        <p className="truncate text-xl font-bold">{seat.name}</p>
      )}
      {children}
    </li>
  );
}
