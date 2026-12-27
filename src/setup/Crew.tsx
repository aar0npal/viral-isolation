import type { PointerEvent, ReactNode } from "react";
import { lazy, Suspense, useRef, useState } from "react";
import type { MapId } from "../board/board";
import { sfx } from "../audio/audio";
import type { CrewMember } from "../scene/CrewStage";
import { CHARACTERS, describeLook } from "../session/characters";
import { Icon } from "../ui/Icon";
import { portraitSrc } from "../ui/Portrait";
import { useKey } from "../ui/useShortcut";

const CrewStage = lazy(() => import("../scene/CrewStage"));

/** A flick is this quick, and at least this long in pixels. Anything slower turns the character. */
const FLICK = { ms: 260, px: 48 };

interface CrewProps {
  title: string;
  seats: readonly (CrewMember & { name: string; bot: boolean })[];
  chosen: string;
  /** Shows only the chosen one, up close, with a way to turn through the characters. */
  close: boolean;
  map: MapId;
  /** Somebody on the stage was tapped. */
  onTap: (id: string) => void;
  /** The chosen one asks for another character, with an arrow, a key or a swipe. */
  onLook: (look: number) => void;
  /** Set while there is room for one more. */
  onAdd: { label: string; run: () => void } | null;
  note?: ReactNode;
  /** Buttons over the picture. */
  children?: ReactNode;
}

/** Everybody at the table on one stage, in front of the map they will play on. */
export function Crew({ title, seats, chosen, close, map, onTap, onLook, onAdd, note, children }: CrewProps) {
  const [poked, setPoked] = useState<{ id: string; times: number } | null>(null);
  const turnRef = useRef(0);
  const survivors = seats.filter((seat) => seat.role === "survivor");
  const places = [...survivors, ...(onAdd ? [null] : []), ...seats.filter((seat) => seat.role === "viral")];
  const seat = seats.find((other) => other.id === chosen) ?? seats[0]!;
  const { title: character, about } = describeLook(seat.role, seat.look);
  const { length } = CHARACTERS[seat.role];

  const poke = (id: string) => {
    setPoked({ id, times: (poked?.times ?? 0) + 1 });
    sfx.play(seats.find((other) => other.id === id)?.role === "viral" ? "bite" : "step");
  };
  const turn = (by: 1 | -1) => {
    turnRef.current = 0;
    onLook(((seat.look - 1 + by + length) % length) + 1);
    sfx.play("card");
  };
  useKey("ArrowLeft", close ? () => turn(-1) : null);
  useKey("ArrowRight", close ? () => turn(1) : null);

  return (
    <section aria-label="Characters" className="bg-ink relative isolate min-h-0 overflow-hidden">
      <img
        key={map}
        src={`/maps/${map}.webp`}
        alt=""
        className="animate-fade absolute inset-0 -z-20 size-full object-cover opacity-40"
      />
      <div className="from-ink to-ink/70 absolute inset-0 -z-10 bg-linear-to-t via-transparent" />
      <Suspense
        fallback={
          <ul className="flex size-full items-center" aria-hidden>
            {places.map((member, i) => (
              <li key={member?.id ?? i} className="flex-1">
                {member && (
                  <img src={portraitSrc(member.role, member.look)} alt="" className="mx-auto w-full max-w-24" />
                )}
              </li>
            ))}
          </ul>
        }
      >
        <CrewStage places={places} chosen={seat.id} close={close} poked={poked} turnRef={turnRef} />
      </Suspense>

      {close ? (
        <>
          <Turner turnRef={turnRef} onFlick={turn} onTap={() => poke(seat.id)} />
          {([-1, 1] as const).map((by) => (
            <button
              key={by}
              type="button"
              aria-label={by === 1 ? "Next character" : "Previous character"}
              onClick={() => turn(by)}
              className={`text-bone/75 hover:text-bone bg-night/80 absolute top-1/2 grid size-12 -translate-y-1/2 place-items-center rounded-full border-2 border-black transition-transform active:scale-90 ${by === 1 ? "right-2" : "left-2"}`}
            >
              <Icon name="back" className={by === 1 ? "rotate-180" : ""} />
            </button>
          ))}
          <div
            className="animate-rise pointer-events-none absolute inset-x-0 bottom-0 p-2 text-center wide:p-8"
            aria-live="polite"
          >
            <h1 className="font-title text-3xl leading-none text-white drop-shadow-[0_3px_0_#000] wide:text-6xl">
              {character}
            </h1>
            <p className="text-bone/85 mx-auto mt-1 max-w-md text-base leading-tight wide:text-xl short:hidden">
              {about}
            </p>
            {note}
          </div>
        </>
      ) : (
        <>
          <h1 className="font-title pointer-events-none absolute inset-x-0 top-3 text-center text-3xl leading-none text-white drop-shadow-[0_3px_0_#000] wide:top-8 wide:text-6xl">
            {title}
          </h1>
          <ul className="absolute inset-0 flex" aria-label="Crew">
            {places.map((member) =>
              member ? (
                <li key={member.id} className="min-w-0 flex-1">
                  <button
                    type="button"
                    aria-pressed={member.id === seat.id}
                    onClick={() => {
                      poke(member.id);
                      onTap(member.id);
                    }}
                    className="group flex size-full flex-col items-center justify-end px-0.5 pb-3 wide:pb-10"
                  >
                    <span
                      className={`flex max-w-full items-center gap-1 rounded-full border-2 border-black px-1.5 text-sm leading-snug font-semibold transition-colors sm:px-2 sm:text-base wide:text-xl ${member.id === seat.id ? "bg-gate text-black" : "bg-night group-hover:bg-slate"}`}
                    >
                      <Icon name={member.bot ? "bot" : "person"} className="size-4 shrink-0" />
                      <span className="truncate">{member.name || "No name"}</span>
                      <span className="sr-only">{member.bot ? ", computer" : ", person"}</span>
                    </span>
                  </button>
                </li>
              ) : (
                <li key="free" className="min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={onAdd!.run}
                    className="text-bone/80 hover:text-bone group flex size-full flex-col items-center justify-end gap-3 pb-3 wide:pb-10"
                  >
                    <span className="bg-night/70 group-hover:bg-slate grid size-12 place-items-center rounded-full border-2 border-dashed border-current wide:size-16">
                      <Icon name="plus" />
                    </span>
                    <span className="text-base leading-snug font-semibold wide:text-xl">{onAdd!.label}</span>
                  </button>
                </li>
              ),
            )}
          </ul>
        </>
      )}
      {children}
    </section>
  );
}

interface TurnerProps {
  turnRef: { current: number };
  /** A quick swipe: 1 asks for the next character, -1 for the one before. */
  onFlick: (by: 1 | -1) => void;
  onTap: () => void;
}

/** Drag sideways to look around the character. */
function Turner({ turnRef, onFlick, onTap }: TurnerProps) {
  const start = useRef({ x: 0, at: 0 });
  const settle = ({ clientX, timeStamp }: PointerEvent) => {
    const way = clientX - start.current.x;
    if (timeStamp - start.current.at > FLICK.ms) return;
    if (Math.abs(way) > FLICK.px) onFlick(way < 0 ? 1 : -1);
    else if (Math.abs(way) < 6) onTap();
  };
  return (
    <div
      className="absolute inset-0 cursor-grab touch-pan-y active:cursor-grabbing"
      onPointerDown={({ clientX, timeStamp }) => (start.current = { x: clientX, at: timeStamp })}
      onPointerMove={(event) => {
        if (event.buttons > 0) turnRef.current += event.movementX * 0.012;
      }}
      onPointerUp={settle}
    />
  );
}
