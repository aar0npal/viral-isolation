import type { ReactNode } from "react";
import { lazy, Suspense } from "react";
import type { Seat } from "../engine";
import { sfx } from "../audio/audio";
import { describeLook, SURVIVOR_LOOKS, VIRAL_LOOKS } from "../scene/people";
import { Icon } from "../ui/Icon";
import { portraitSrc } from "../ui/Portrait";
import { useKey } from "../ui/useShortcut";

const CharacterStage = lazy(() => import("../scene/CharacterStage"));

export const looksFor = (role: Seat["role"]) => (role === "viral" ? VIRAL_LOOKS : SURVIVOR_LOOKS);

interface ShowcaseProps {
  seat: Pick<Seat, "role" | "look" | "hat">;
  /** Somebody asked for another character, with an arrow, a key or a swipe. */
  onLook: (look: number) => void;
  /** Buttons over the picture. */
  children?: ReactNode;
  note?: ReactNode;
}

/** The chosen character on a stage, with a way to turn through the others. */
export function Showcase({ seat, onLook, children, note }: ShowcaseProps) {
  const { title, about } = describeLook(seat.role, seat.look);
  const { length } = looksFor(seat.role);
  const turn = (by: 1 | -1) => {
    onLook(((seat.look - 1 + by + length) % length) + 1);
    sfx.play("card");
  };
  useKey("ArrowLeft", () => turn(-1));
  useKey("ArrowRight", () => turn(1));

  return (
    <section
      aria-label="Character"
      className={`relative isolate overflow-hidden transition-colors duration-500 ${seat.role === "viral" ? "bg-[#1d2a1b]" : "bg-[#1c2230]"}`}
    >
      <div className="to-ink absolute inset-0 -z-10 bg-radial from-transparent to-85%" />
      <div className="absolute inset-0 bottom-24 wide:bottom-28 short:bottom-20">
        <Suspense
          fallback={
            <img src={portraitSrc(seat.role, seat.look)} alt="" className="mx-auto h-full max-h-60 object-contain" />
          }
        >
          <CharacterStage role={seat.role} look={seat.look} hat={seat.hat} onFlick={turn} />
        </Suspense>
      </div>
      {([-1, 1] as const).map((by) => (
        <button
          key={by}
          type="button"
          aria-label={by === 1 ? "Next character" : "Previous character"}
          onClick={() => turn(by)}
          className={`text-bone/75 hover:text-bone absolute top-1/2 grid h-24 w-14 -translate-y-1/2 place-items-center transition-transform active:scale-90 ${by === 1 ? "right-0" : "left-0"}`}
        >
          <Icon name="back" className={`size-10 drop-shadow-[0_3px_0_#000] ${by === 1 ? "rotate-180" : ""}`} />
        </button>
      ))}
      {children}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 p-3 text-center wide:p-8" aria-live="polite">
        <h1 className="font-title text-4xl leading-none text-white drop-shadow-[0_3px_0_#000] wide:text-6xl short:text-3xl">
          {title}
        </h1>
        <p className="text-bone/85 mx-auto mt-1 max-w-md text-lg leading-tight wide:text-xl">{about}</p>
        {note}
      </div>
    </section>
  );
}
