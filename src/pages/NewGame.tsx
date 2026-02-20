import { useState } from "react";
import { Link, useNavigate } from "react-router";
import type { Seat } from "../engine";
import { MAX_SURVIVORS, MIN_SURVIVORS } from "../engine";
import { Button } from "../ui/Button";
import { SeatCard } from "../ui/SeatCard";

const NAMES = ["Mara", "Theo", "Ines", "Cole"];
const LOOKS = [7, 5, 1, 8];

const survivorSeat = (index: number, bot: boolean): Seat => ({
  id: `s${index + 1}`,
  name: NAMES[index]!,
  role: "survivor",
  look: LOOKS[index]!,
  bot,
});

const START: Seat[] = [
  survivorSeat(0, false),
  survivorSeat(1, true),
  survivorSeat(2, true),
  survivorSeat(3, true),
  { id: "viral", name: "The Viral", role: "viral", look: 2, bot: true },
];

export default function NewGame() {
  const navigate = useNavigate();
  const [seats, setSeats] = useState(START);
  const survivors = seats.filter((seat) => seat.role === "survivor");
  const people = seats.filter((seat) => !seat.bot).length;
  const blank = seats.some((seat) => seat.name.trim() === "");

  const update = (id: string, change: Partial<Seat>) =>
    setSeats((all) => all.map((seat) => (seat.id === id ? { ...seat, ...change } : seat)));

  const start = () => {
    const seed = crypto.getRandomValues(new Uint32Array(1))[0]!;
    void navigate("/play", { state: { seats, seed } });
  };

  return (
    <main className="mx-auto max-w-5xl p-5 pb-12">
      <Link to="/" className="text-fog hover:text-bone inline-flex min-h-11 items-center">
        ‹ Main menu
      </Link>
      <h1 className="text-5xl font-bold">Who is playing?</h1>
      <p className="text-bone/80 mt-1 mb-6 max-w-2xl text-xl">
        Give each seat to a person or the computer. People share this screen and pass it around.
      </p>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(10.25rem,1fr))] gap-3">
        {seats.map((seat) => (
          <SeatCard
            key={seat.id}
            seat={seat}
            editable
            taken={survivors
              .filter((other) => other.id !== seat.id && seat.role === "survivor")
              .map((other) => other.look)}
            onChange={(change) => update(seat.id, change)}
          >
            <Button
              aria-pressed={!seat.bot}
              variant={seat.bot ? "ghost" : "primary"}
              onClick={() => update(seat.id, { bot: !seat.bot })}
            >
              {seat.bot ? "Computer" : "Person"}
            </Button>
            {seat.role === "survivor" && survivors.length > MIN_SURVIVORS && (
              <button
                type="button"
                className="text-bone/70 hover:text-bone min-h-11 underline underline-offset-4"
                onClick={() => setSeats((all) => all.filter((other) => other.id !== seat.id))}
              >
                Remove
              </button>
            )}
          </SeatCard>
        ))}
      </ul>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Button variant="primary" className="min-h-14 px-8 text-2xl" disabled={blank} onClick={start}>
          {people === 0 ? "Watch the bots" : "Start game"}
        </Button>
        {survivors.length < MAX_SURVIVORS && (
          <Button
            className="min-h-14"
            onClick={() => {
              const index = START.findIndex((seat) => !seats.some((other) => other.id === seat.id));
              const look = LOOKS.find((n) => !survivors.some((s) => s.look === n)) ?? LOOKS[index]!;
              setSeats((all) => [{ ...survivorSeat(index, true), look }, ...all]);
            }}
          >
            Add a survivor
          </Button>
        )}
        {blank && <p className="text-[#ff8a86]">Every seat needs a name.</p>}
      </div>
    </main>
  );
}
