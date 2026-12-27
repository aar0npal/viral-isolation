import { useState } from "react";
import { Link, useNavigate } from "react-router";
import type { BotLevel, HouseRules, Seat } from "../engine";
import { MAX_SURVIVORS, MIN_SURVIVORS } from "../engine";
import { randomInt, shuffle } from "../engine/rng";
import { sfx } from "../audio/audio";
import { CHARACTERS } from "../session/characters";
import { loadCast, newGame, saveCast } from "../session/cast";
import { loadRecord, tally } from "../session/record";
import { ownedHats } from "../session/wardrobe";
import { MapChoice } from "../setup/MapChoice";
import { Showcase } from "../setup/Showcase";
import { BotLevels, HouseRulesForm } from "../setup/TableRules";
import { Wardrobe } from "../setup/Wardrobe";
import { Button } from "../ui/Button";
import { Icon } from "../ui/Icon";
import { portraitSrc } from "../ui/Portrait";
import { Segmented } from "../ui/Segmented";
import { VillageLooks } from "../ui/VillageLooks";
import { changeSettings, useSettings } from "../ui/settings";
import { useTitle } from "../ui/useTitle";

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
  const { village } = useSettings();
  const navigate = useNavigate();
  const [last] = useState(loadCast);
  const [seats, setSeats] = useState(last?.seats ?? START);
  const [selectedId, setSelectedId] = useState(seats[0]!.id);
  const [record] = useState(loadRecord);
  const [level, setLevel] = useState<BotLevel>(last?.level ?? "sharp");
  const [rules, setRules] = useState<HouseRules>(last?.rules ?? {});

  const seat = seats.find((other) => other.id === selectedId) ?? seats[0]!;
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
    const free =
      CHARACTERS.survivor.findIndex((_, i) => !seats.some((s) => s.role === "survivor" && s.look === i + 1)) + 1;
    const joined = { ...survivorSeat(index, true), look: free };
    setSeats((all) => [...all.slice(0, -1), joined, all.at(-1)!]);
    setSelectedId(joined.id);
  };

  /** New faces and hats for everybody. Names and seats stay. */
  const mixUp = () => {
    const rng = { rng: crypto.getRandomValues(new Int32Array(1))[0]! };
    const faces = shuffle(
      rng,
      CHARACTERS.survivor.map((_, i) => i + 1),
    );
    const hats = [undefined, ...ownedHats().map((hat) => hat.id)];
    sfx.play("dice");
    setSeats((all) =>
      all.map(({ id, name, role, bot }, i) => ({
        id,
        name,
        role,
        bot,
        look: role === "viral" ? randomInt(rng, 1, CHARACTERS.viral.length) : faces[i]!,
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
      <Showcase
        seat={seat}
        onLook={wear}
        note={
          played > 0 && (
            <p className="text-gate mt-1 text-lg leading-tight font-semibold">
              {won} of {played} {played === 1 ? "game" : "games"} won
            </p>
          )
        }
      >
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
      </Showcase>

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

        <Wardrobe seat={seat} onLook={wear} onHat={(hat) => update({ hat })} />

        {people < seats.length && <BotLevels level={level} onChange={setLevel} />}
        <MapChoice map={rules.map ?? "village"} onChange={(map) => setRules({ ...rules, map })} />
        <VillageLooks look={village} onChange={(look) => changeSettings({ village: look })} />
        <HouseRulesForm rules={rules} onChange={setRules} />

        <div className="bg-night sticky bottom-0 short:-bottom-5 -m-3 flex gap-2 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:-m-5 sm:p-5">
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
