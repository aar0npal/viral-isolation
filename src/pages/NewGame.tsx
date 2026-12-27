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
import { Crew } from "../setup/Crew";
import { MapChoice } from "../setup/MapChoice";
import type { SetupTab } from "../setup/SetupScreen";
import { SetupScreen } from "../setup/SetupScreen";
import { BotLevels, HouseRulesForm } from "../setup/TableRules";
import { Wardrobe } from "../setup/Wardrobe";
import { Button, buttonClass } from "../ui/Button";
import { Icon } from "../ui/Icon";
import { Segmented } from "../ui/Segmented";
import { TextField } from "../ui/TextField";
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
  const [tab, setTab] = useState<SetupTab>("players");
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
    <SetupScreen
      tab={tab}
      onTab={setTab}
      crew={
        <Crew
          title="New game"
          seats={seats}
          chosen={seat.id}
          close={tab === "looks"}
          map={rules.map ?? "village"}
          onTap={(id) => (id === seat.id ? setTab("looks") : setSelectedId(id))}
          onLook={wear}
          onAdd={survivorCount < MAX_SURVIVORS ? { label: "Add", run: add } : null}
          note={
            played > 0 && (
              <p className="text-gate leading-tight font-semibold">
                {won} of {played} {played === 1 ? "game" : "games"} won
              </p>
            )
          }
        >
          <Link to="/" aria-label="Main menu" className={buttonClass("ghost", "absolute top-2 left-2 min-w-11 px-2")}>
            <Icon name="back" />
          </Link>
        </Crew>
      }
      footer={
        <>
          {blank && (
            <p role="alert" className="text-[#ff8a86]">
              Every player needs a name.
            </p>
          )}
          <div className="flex gap-2">
            <Button className="min-h-14 px-4" aria-label="New faces for everybody" onClick={mixUp}>
              <Icon name="shuffle" />
            </Button>
            <Button variant="primary" className="min-h-14 grow text-2xl" disabled={blank} onClick={start}>
              <Icon name="play" />
              {people === 0 ? "Watch the bots" : "Start game"}
            </Button>
          </div>
        </>
      }
    >
      {tab === "players" && (
        <>
          <p className="text-bone/75 leading-tight">Tap somebody on the stage to change them.</p>
          <TextField
            label="Name"
            value={seat.name}
            maxLength={16}
            onChange={(event) => update({ name: event.target.value })}
          />
          <Segmented
            label={`${seat.name || "This player"} is`}
            titled
            value={seat.bot ? "bot" : "person"}
            options={[
              { value: "person", label: "A person", icon: "person" },
              { value: "bot", label: "A bot", icon: "bot" },
            ]}
            onChange={(value) => update({ bot: value === "bot" })}
          />
          <div className="flex gap-2">
            <Button className="grow" onClick={() => setTab("looks")}>
              <Icon name="hat" />
              Change looks
            </Button>
            {seat.role === "survivor" && survivorCount > MIN_SURVIVORS && (
              <Button
                variant="danger"
                aria-label={`Remove ${seat.name}`}
                onClick={() => setSeats((all) => all.filter((other) => other.id !== seat.id))}
              >
                <Icon name="close" />
                Remove
              </Button>
            )}
          </div>
        </>
      )}
      {tab === "looks" && <Wardrobe seat={seat} onLook={wear} onHat={(hat) => update({ hat })} />}
      {tab === "game" && (
        <>
          <MapChoice map={rules.map ?? "village"} onChange={(map) => setRules({ ...rules, map })} />
          {people < seats.length && <BotLevels level={level} onChange={setLevel} />}
          <VillageLooks look={village} onChange={(look) => changeSettings({ village: look })} />
          <HouseRulesForm rules={rules} onChange={setRules} />
        </>
      )}
    </SetupScreen>
  );
}
