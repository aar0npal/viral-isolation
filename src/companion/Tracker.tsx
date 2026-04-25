import type { ReactNode } from "react";
import type { EventId, SkillId } from "../engine";
import { canLearn, EVENT_INFO, SKILL_COST, SKILL_IDS, SKILLS } from "../engine";
import { Button } from "../ui/Button";
import { portraitSrc } from "../ui/Portrait";
import type { CompanionAction, CompanionGame, CompanionSurvivor, EventTable } from "./companion";
import { currentSurvivor, onBoard } from "./companion";
import { DiceTray } from "./DiceTray";
import { HoldButton } from "./HoldButton";
import { TurnTimer } from "./TurnTimer";

interface TrackerProps {
  game: CompanionGame;
  act: (action: CompanionAction) => void;
}

export function Tracker({ game, act }: TrackerProps) {
  const current = currentSurvivor(game);
  return (
    <div className="grid gap-4">
      <TurnOrder game={game} />
      <Result game={game} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-3xl font-bold">{current?.name ?? game.viral.name}&rsquo;s turn</h2>
        <HoldButton variant="primary" onConfirm={() => act({ type: "end-turn" })}>
          End turn
        </HoldButton>
      </div>
      {current ? <SurvivorTurn game={game} me={current} act={act} /> : <ViralTurn game={game} act={act} />}
      <Panel title="Dice">
        <DiceTray usual={current?.status === "infected" ? 1 : 2} />
      </Panel>
      <Panel title="Sand timer">
        <TurnTimer key={`${game.round}-${game.turn}`} />
      </Panel>
      <Panel title="Random events">
        <p className="mb-3 text-[#a9b5b0]">Draw one when a player skips, or ends a turn on a purple node.</p>
        <div className="flex flex-wrap gap-2">
          <DrawButton table={current ? "survivor" : "viral"} act={act}>
            Skipped turn
          </DrawButton>
          <DrawButton table="node" act={act}>
            Purple node
          </DrawButton>
        </div>
      </Panel>
      <Diary game={game} />
    </div>
  );
}

/** Settles arguments about who did what. Newest first. */
function Diary({ game }: { game: CompanionGame }) {
  if (game.diary.length === 0) return null;
  return (
    <details className="rounded-md border-2 border-black bg-night p-4">
      <summary className="cursor-pointer text-xl font-bold">What happened so far</summary>
      <ol className="mt-2 grid max-h-72 gap-1 overflow-y-auto">
        {game.diary
          .map(({ round, text }, i) => (
            // The diary only grows at its end, so a line keeps its place.
            // oxlint-disable-next-line react/no-array-index-key
            <li key={i} className="flex gap-3">
              <span className="w-18 shrink-0 text-[#a9b5b0] tabular-nums">Round {round}</span>
              {text}
            </li>
          ))
          .toReversed()}
      </ol>
    </details>
  );
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-md border-2 border-black bg-night p-4">
      <h3 className="mb-2 text-xl font-bold">{title}</h3>
      {children}
    </section>
  );
}

const STATUS_COLOR: Record<CompanionSurvivor["status"], string> = {
  healthy: "text-[#a9b5b0]",
  infected: "text-[#7fd36c]",
  escaped: "text-gate",
  dead: "text-[#ff8a86]",
};

function TurnOrder({ game }: { game: CompanionGame }) {
  return (
    <ol className="flex flex-wrap gap-2" aria-label="Turn order">
      {game.order.map((id, i) => {
        const survivor = game.survivors.find((s) => s.id === id);
        const active = i === game.turn;
        return (
          <li
            key={id}
            aria-current={active ? "step" : undefined}
            className={`flex items-center gap-2 rounded-md border-2 py-1 pr-3 pl-1 leading-tight transition-colors ${active ? "border-gate bg-slate" : "border-black bg-night"}`}
          >
            <img
              src={
                survivor
                  ? portraitSrc("survivor", survivor.look, survivor.status === "infected" || survivor.status === "dead")
                  : portraitSrc("viral", 2)
              }
              alt=""
              className="size-11"
            />
            <div className="grid">
              <span className="font-bold">{survivor?.name ?? game.viral.name}</span>
              {survivor ? (
                <span className={STATUS_COLOR[survivor.status]}>
                  {survivor.status}
                  {survivor.hasKeycard && ", keycard"}
                </span>
              ) : (
                <span className="text-[#a9b5b0] tabular-nums">{game.viral.points} pts</span>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

const FOUND_TEXT = {
  keycard: "Your keycard! Take one and keep it face up.",
  item: "Draw an item card.",
  nothing: "Empty. No card this time.",
};

/** Always mounted, so screen readers hear each new result. */
function Result({ game }: { game: CompanionGame }) {
  const { result } = game;
  let title = `Round ${game.round}`;
  let text = "Move the pieces on the board, then record what happened here.";
  if (result?.kind === "house") {
    title = `House ${result.house}`;
    text = FOUND_TEXT[result.found];
  } else if (result?.kind === "event") {
    const info = EVENT_INFO[result.event as EventId];
    title = info.name;
    text = info.text;
  } else if (result?.kind === "announce") {
    title = "Keycard locations. Remember them!";
    text = game.survivors.map((s) => `${s.name}: house ${s.keycardHouse}`).join(" · ");
  }
  return (
    <output
      className={`block min-h-24 rounded-md border-2 border-black p-4 ${result ? "bg-event text-white" : "bg-moss"}`}
    >
      <strong className="block text-2xl font-bold">{title}</strong>
      {text}
    </output>
  );
}

function DrawButton({ table, act, children }: { table: EventTable; act: TrackerProps["act"]; children: ReactNode }) {
  return (
    <HoldButton variant="ghost" onConfirm={() => act({ type: "draw", table })}>
      {children}
    </HoldButton>
  );
}

function SurvivorTurn({ game, me, act }: TrackerProps & { me: CompanionSurvivor }) {
  const infected = game.survivors.filter((s) => s.id !== me.id && s.status === "infected");
  if (me.status === "infected") {
    return (
      <Panel title="Infected">
        <p>Roll 1 die. You cannot use items or enter houses. Find someone with a cure.</p>
      </Panel>
    );
  }
  return (
    <>
      <Panel title="Search a house">
        <div className="grid grid-cols-[repeat(auto-fill,minmax(4rem,1fr))] gap-2">
          {game.houses.map((_, i) => {
            const house = i + 1;
            return (
              <HoldButton
                key={`house-${house}`}
                variant="ghost"
                disabled={me.searched.includes(house)}
                onConfirm={() => act({ type: "search", house })}
              >
                <span className="sr-only">House </span>
                {house}
              </HoldButton>
            );
          })}
        </div>
      </Panel>
      <Panel title="What happened?">
        <div className="flex flex-wrap gap-2">
          <HoldButton onConfirm={() => act({ type: "infect", id: me.id })}>I got infected</HoldButton>
          <HoldButton variant="ghost" onConfirm={() => act({ type: "escape", id: me.id })}>
            I escaped
          </HoldButton>
          {infected.map((s) => (
            <HoldButton key={s.id} variant="ghost" onConfirm={() => act({ type: "cure", id: s.id })}>
              Cure {s.name}
            </HoldButton>
          ))}
        </div>
      </Panel>
    </>
  );
}

function ViralTurn({ game, act }: TrackerProps) {
  const { viral, survivors } = game;
  const apex = viral.skills.includes("apex");
  const prey = survivors.filter((s) => (apex ? onBoard(s) : s.status === "healthy"));
  return (
    <>
      <Panel title={apex ? "Kill" : "Infect"}>
        <div className="flex flex-wrap gap-2">
          {prey.map((s) => (
            <HoldButton key={s.id} onConfirm={() => act({ type: apex ? "kill" : "infect", id: s.id })}>
              {s.name}
            </HoldButton>
          ))}
        </div>
      </Panel>
      <Panel title={`Skills: ${viral.points} points`}>
        <ul className="grid gap-2 sm:grid-cols-2">
          {SKILL_IDS.map((id) => (
            <Skill key={id} id={id} game={game} onLearn={() => act({ type: "learn", skill: id })} />
          ))}
        </ul>
      </Panel>
    </>
  );
}

function Skill({ id, game, onLearn }: { id: SkillId; game: CompanionGame; onLearn: () => void }) {
  const { name, effect, requires } = SKILLS[id];
  const { skills, points } = game.viral;
  const owned = skills.includes(id);
  const missing = requires.filter((other) => !skills.includes(other));
  return (
    <li className={`flex gap-3 rounded-md border-2 p-3 ${owned ? "border-virus" : "border-black bg-slate"}`}>
      <img src={`/skills/${id}.webp`} alt="" width={48} height={48} className="size-12 shrink-0" />
      <div className="grid grow content-start gap-1">
        <p className="text-xl font-bold">{name}</p>
        <p>{effect}</p>
        {owned ? (
          <p className="font-bold text-[#7fd36c]">Learned</p>
        ) : missing.length > 0 ? (
          <p className="text-[#a9b5b0]">Needs {missing.map((other) => SKILLS[other].name).join(" and ")}</p>
        ) : (
          <Button className="justify-self-start" disabled={!canLearn(id, skills, points)} onClick={onLearn}>
            Learn for {SKILL_COST} points
          </Button>
        )}
      </div>
    </li>
  );
}

export function Results({ game }: { game: CompanionGame }) {
  return (
    <section className="grid gap-4 rounded-md border-2 border-black bg-night p-5">
      <h2 className="text-3xl font-bold">
        {game.winner === "viral" ? `${game.viral.name} wins` : "The survivors win"} in round {game.round}
      </h2>
      <div className="overflow-x-auto">
        <table className="w-full text-left tabular-nums">
          <thead className="text-[#a9b5b0]">
            <tr>
              {["Survivor", "Ending", "Keycard", "Cures given", "Healthy rounds", "Houses"].map((heading) => (
                <th key={heading} scope="col" className="py-1 pr-4 font-semibold">
                  {heading}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {game.survivors.map((s) => (
              <tr key={s.id} className="border-t-2 border-black">
                <th scope="row" className="py-2 pr-4">
                  {s.name}
                </th>
                <td className={`pr-4 ${STATUS_COLOR[s.status]}`}>{s.status}</td>
                <td className="pr-4">{s.hasKeycard ? "Found" : `Was in house ${s.keycardHouse}`}</td>
                <td className="pr-4">{s.cures}</td>
                <td className="pr-4">{s.cleanRounds}</td>
                <td>{s.searched.join(", ") || "None"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Diary game={game} />
      <p>
        {game.viral.name}: {game.viral.infections} infections, {game.viral.kills} kills. Skills:{" "}
        {game.viral.skills.map((id) => SKILLS[id].name).join(", ") || "none"}.
      </p>
    </section>
  );
}
