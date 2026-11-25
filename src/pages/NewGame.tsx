import { lazy, Suspense, useState } from "react";
import { Link, useNavigate } from "react-router";
import type { BotLevel, HouseRules, Seat } from "../engine";
import { MAX_SURVIVORS, MIN_SURVIVORS, SIGHT } from "../engine";
import { randomInt, shuffle } from "../engine/rng";
import { sfx } from "../audio/audio";
import { describeLook, SURVIVOR_LOOKS, VIRAL_LOOKS } from "../scene/people";
import { loadCast, newGame, saveCast } from "../session/cast";
import { loadRecord, tally } from "../session/record";
import { ownedHats } from "../session/wardrobe";
import { Button } from "../ui/Button";
import { Check } from "../ui/Check";
import { HatRack } from "../ui/HatRack";
import { Icon } from "../ui/Icon";
import { portraitSrc } from "../ui/Portrait";
import { Segmented } from "../ui/Segmented";
import { useKey } from "../ui/useShortcut";
import { useTitle } from "../ui/useTitle";

const CharacterStage = lazy(() => import("../scene/CharacterStage"));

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
  useTitle("New game");
  const navigate = useNavigate();
  const [last] = useState(loadCast);
  const [seats, setSeats] = useState(last?.seats ?? START);
  const [selectedId, setSelectedId] = useState(seats[0]!.id);
  const [record] = useState(loadRecord);
  const [rack, setRack] = useState<"characters" | "hats">("characters");
  const [level, setLevel] = useState<BotLevel>(last?.level ?? "sharp");
  const [rules, setRules] = useState<HouseRules>(last?.rules ?? {});

  const seat = seats.find((other) => other.id === selectedId) ?? seats[0]!;
  const { title, about } = describeLook(seat.role, seat.look);
  const { played, won } = tally(record, seat.role, seat.look);
  const survivorCount = seats.filter((other) => other.role === "survivor").length;
  const people = seats.filter((other) => !other.bot).length;
  const blank = seats.some((other) => other.name.trim() === "");

  const update = (change: Partial<Seat>) =>
    setSeats((all) => all.map((other) => (other.id === seat.id ? { ...other, ...change } : other)));

  /** Taking a character somebody else has swaps the two. */
  const wear = (look: number) =>
    setSeats((all) =>
      all.map((other) => {
        if (other.id === seat.id) return { ...other, look };
        return other.role === seat.role && other.look === look ? { ...other, look: seat.look } : other;
      }),
    );

  const add = () => {
    const index = START.findIndex((start) => !seats.some((other) => other.id === start.id));
    const free = SURVIVOR_LOOKS.findIndex((_, i) => !seats.some((s) => s.role === "survivor" && s.look === i + 1)) + 1;
    const joined = { ...survivorSeat(index, true), look: free };
    setSeats((all) => [...all.slice(0, -1), joined, all.at(-1)!]);
    setSelectedId(joined.id);
  };

  const looks = seat.role === "viral" ? VIRAL_LOOKS : SURVIVOR_LOOKS;
  const turn = (by: 1 | -1) => {
    wear(((seat.look - 1 + by + looks.length) % looks.length) + 1);
    sfx.play("card");
  };
  useKey("ArrowLeft", () => turn(-1));
  useKey("ArrowRight", () => turn(1));

  /** New faces and hats for everybody. Names and seats stay. */
  const mixUp = () => {
    const rng = { rng: crypto.getRandomValues(new Int32Array(1))[0]! };
    const faces = shuffle(
      rng,
      SURVIVOR_LOOKS.map((_, i) => i + 1),
    );
    const hats = [undefined, ...ownedHats().map((hat) => hat.id)];
    sfx.play("dice");
    setSeats((all) =>
      all.map(({ id, name, role, bot }, i) => ({
        id,
        name,
        role,
        bot,
        look: role === "viral" ? randomInt(rng, 1, VIRAL_LOOKS.length) : faces[i]!,
        hat: hats[randomInt(rng, 0, hats.length - 1)],
      })),
    );
  };

  const start = () => {
    const cast = { seats, level, rules };
    saveCast(cast);
    void navigate("/play", { state: newGame(cast) });
  };

  return (
    <main className="short:grid-cols-2 grid min-h-dvh grid-rows-[minmax(16rem,1fr)_auto] wide:grid-cols-[1fr_28rem] wide:grid-rows-1 short:grid-rows-1">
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
        <Link
          to="/"
          aria-label="Main menu"
          className="hover:bg-slate absolute top-2 left-2 grid size-12 place-items-center rounded-md"
        >
          <Icon name="back" />
        </Link>
        {seat.role === "survivor" && survivorCount > MIN_SURVIVORS && (
          <button
            type="button"
            className="text-bone/75 hover:bg-slate absolute top-2 right-2 min-h-12 rounded-md px-3"
            onClick={() => setSeats((all) => all.filter((other) => other.id !== seat.id))}
          >
            Remove {seat.name}
          </button>
        )}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 p-3 text-center wide:p-8" aria-live="polite">
          <h1 className="font-title text-4xl leading-none text-white drop-shadow-[0_3px_0_#000] wide:text-6xl short:text-3xl">
            {title}
          </h1>
          <p className="text-bone/85 mx-auto mt-1 max-w-md text-lg leading-tight wide:text-xl">{about}</p>
          {played > 0 && (
            <p className="text-gate mt-1 text-lg leading-tight font-semibold">
              {won} of {played} {played === 1 ? "game" : "games"} won
            </p>
          )}
        </div>
      </section>

      <div className="bg-night grid content-end gap-3 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:p-5 wide:content-center wide:gap-5 short:max-h-dvh short:content-start short:overflow-y-auto">
        <ul className="grid grid-cols-5 gap-1.5" aria-label="Players">
          {seats.map((other) => (
            <li key={other.id}>
              <button
                type="button"
                aria-pressed={other.id === seat.id}
                onClick={() => setSelectedId(other.id)}
                className={`relative grid w-full justify-items-center rounded-md border-2 px-1 pt-1 pb-0.5 transition-colors ${other.id === seat.id ? "border-gate bg-slate" : "hover:bg-slate border-black"} ${other.role === "viral" ? "bg-moss" : ""}`}
              >
                <img src={portraitSrc(other.role, other.look)} alt="" className="size-12 sm:size-14" />
                <span className="w-full truncate text-base font-semibold">{other.name || "No name"}</span>
                <span className="sr-only">{other.bot ? ", computer" : ", person"}</span>
                <Icon
                  name={other.bot ? "bot" : "person"}
                  className={`bg-ink absolute top-1 right-1 size-6 rounded-full p-1 ${other.bot ? "text-fog" : "text-gate"}`}
                />
              </button>
            </li>
          ))}
          {survivorCount < MAX_SURVIVORS && (
            <li>
              <button
                type="button"
                onClick={add}
                aria-label="Add a survivor"
                className="text-fog hover:text-bone border-slate grid size-full min-h-20 place-items-center rounded-md border-2 border-dashed"
              >
                <Icon name="plus" />
              </button>
            </li>
          )}
        </ul>

        <div className="grid grid-cols-2 gap-2">
          <input
            aria-label="Name"
            value={seat.name}
            maxLength={16}
            onChange={(event) => update({ name: event.target.value })}
            className="bg-ink min-h-12 w-full min-w-0 rounded-md border-2 border-black px-3 text-xl"
          />
          <Segmented
            label="Played by"
            value={seat.bot ? "bot" : "person"}
            options={[
              { value: "person", label: "Person" },
              { value: "bot", label: "Bot" },
            ]}
            onChange={(value) => update({ bot: value === "bot" })}
          />
        </div>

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
              {looks.map((option, i) => (
                <li key={option.title}>
                  <button
                    type="button"
                    aria-label={option.title}
                    aria-pressed={seat.look === i + 1}
                    onClick={() => wear(i + 1)}
                    className={`grid aspect-square w-full place-items-center rounded-md border-2 transition-colors ${seat.look === i + 1 ? "border-gate bg-slate" : "hover:bg-slate border-transparent"}`}
                  >
                    <img src={portraitSrc(seat.role, i + 1)} alt="" className="w-full max-w-20" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <HatRack chosen={seat.hat} onChoose={(hat) => update({ hat })} />
          )}
        </div>

        {people < seats.length && (
          <Segmented
            label="Bots play"
            value={level}
            options={[
              { value: "relaxed", label: "Relaxed" },
              { value: "sharp", label: "Sharp" },
              { value: "ruthless", label: "Ruthless" },
            ]}
            onChange={setLevel}
          />
        )}

        <details className="group" open={Object.values(rules).some(Boolean)}>
          <summary className="text-bone/75 hover:text-bone flex min-h-11 cursor-pointer list-none items-center gap-2 text-lg font-semibold [&::-webkit-details-marker]:hidden">
            <Icon name="back" className="size-5 rotate-180 transition-transform group-open:-rotate-90" />
            House rules
          </summary>
          <Check
            label={`Darkness: you see the Viral only within ${SIGHT} steps`}
            value={rules.dark ?? false}
            onChange={(dark) => setRules({ ...rules, dark })}
          />
          <Check
            label="Everybody knows where the keycards are"
            value={rules.known ?? false}
            onChange={(known) => setRules({ ...rules, known })}
          />
          <Check
            label="Nothing happens on purple nodes"
            value={rules.calm ?? false}
            onChange={(calm) => setRules({ ...rules, calm })}
          />
          <Check
            label="Houses hold fewer cards"
            value={rules.scarce ?? false}
            onChange={(scarce) => setRules({ ...rules, scarce })}
          />
          <Check
            label="The Viral mutates twice as fast"
            value={rules.fierce ?? false}
            onChange={(fierce) => setRules({ ...rules, fierce })}
          />
        </details>

        <div className="flex gap-2">
          <Button className="min-h-14 px-4" aria-label="New faces for everybody" onClick={mixUp}>
            <Icon name="shuffle" />
          </Button>
          <Button variant="primary" className="min-h-14 grow text-2xl" disabled={blank} onClick={start}>
            <Icon name="play" />
            {people === 0 ? "Watch the bots" : "Start game"}
          </Button>
        </div>
        {blank && (
          <p role="alert" className="text-[#ff8a86]">
            Every player needs a name.
          </p>
        )}
      </div>
    </main>
  );
}
