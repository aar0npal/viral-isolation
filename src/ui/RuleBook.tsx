import type { ReactNode } from "react";
import { useState } from "react";
import type { EventId } from "../engine";
import {
  ANNOUNCE_ROUND,
  EVENT_INFO,
  HAND_LIMIT,
  ITEM_IDS,
  ITEMS,
  NODE_EVENTS,
  POINTS_PER_INFECTION,
  POINTS_PER_TURN,
  SKILL_COST,
  SKILL_IDS,
  SIGHT,
  SKILLS,
  SURVIVOR_EVENTS,
  VIRAL_EVENTS,
} from "../engine";
import { Icon } from "./Icon";
import type { DiscKind } from "./NodeDisc";
import { NodeDisc } from "./NodeDisc";
import { findTerms } from "./rulesIndex";

const SECTIONS = [
  { id: "goal", title: "Goal" },
  { id: "turn", title: "Your turn" },
  { id: "board", title: "The board" },
  { id: "bites", title: "Bites and cures" },
  { id: "items", title: "Items" },
  { id: "skills", title: "Viral skills" },
  { id: "events", title: "Random events" },
  { id: "house", title: "House rules" },
  { id: "online", title: "Playing online" },
] as const;

const NODES: { kind: DiscKind; name: string; text: string }[] = [
  { kind: "regular", name: "Regular", text: "Nothing happens." },
  { kind: "event", name: "Event", text: "End your turn here, alone, and a random event strikes." },
  { kind: "survivor-spawn", name: "Survivor start", text: "Works like a regular node." },
  { kind: "viral-spawn", name: "Viral start", text: "Works like a regular node." },
  { kind: "exit", name: "Exit", text: "Needs a keycard. Once open, it stays open for every healthy survivor." },
  {
    kind: "house",
    name: "House",
    text: "Uses up your steps. Search each house once. Safe until the Viral learns Apex.",
  },
];

const ONLINE = [
  {
    name: "Somebody takes too long",
    text: "The host sets a time for each move. When it runs out, a bot moves until that person acts again.",
  },
  {
    name: "Somebody loses their connection",
    text: "Their seat waits 20 seconds, then a bot plays on. They get it back the moment they return.",
  },
  {
    name: "Somebody comes too late",
    text: "They watch without seeing any cards, and get a free seat in the next game.",
  },
  { name: "Somebody leaves", text: "A bot keeps their seat until the game ends." },
  {
    name: "Nobody else is there",
    text: "Let anybody join, or pick one of the open tables. Bots fill the empty seats.",
  },
];

const SHORTCUTS = [
  { name: "Ladder", cost: "All remaining steps", way: "Both ways" },
  { name: "Tunnel", cost: "All remaining steps", way: "Both ways" },
  { name: "Zipline", cost: "All remaining steps", way: "Down only" },
  { name: "Gondola", cost: "1 step", way: "Both ways" },
  { name: "Boat", cost: "1 step. All of them at Luna Pier", way: "Both ways" },
  { name: "Big wheel", cost: "All remaining steps", way: "Both ways" },
  { name: "Coaster", cost: "All remaining steps", way: "Down only" },
  { name: "Slide", cost: "1 step", way: "Down only" },
  { name: "Cliff", cost: "1 step", way: "Down only, except for a Viral with Pathfinder" },
];

const EVENT_TABLES: { title: string; rows: readonly { id: EventId; chance: number }[] }[] = [
  { title: "Purple node", rows: NODE_EVENTS },
  { title: "Survivor skips", rows: SURVIVOR_EVENTS },
  { title: "Viral skips", rows: VIRAL_EVENTS },
];

/** Every rule, on its own page or in a dialog during a game. */
export function RuleBook() {
  return (
    <>
      <Lookup />
      <nav aria-label="Rules" className="sticky top-0 z-10 -mx-4 my-4 scrollbar-none overflow-x-auto bg-ink px-4 py-2">
        <ul className="flex gap-2">
          {SECTIONS.map(({ id, title }) => (
            <li key={id}>
              <a
                href={`#${id}`}
                className="flex min-h-11 items-center rounded-md border-2 border-black bg-slate px-3 whitespace-nowrap hover:bg-[#3a3648]"
              >
                {title}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="grid gap-10">
        <Section index={0}>
          <Points>
            <li>
              <strong>Survivors:</strong> find your keycard in one of 17 houses, then leave through the exit uninfected.
            </li>
            <li>
              <strong>The Viral:</strong> infect at least 3 of 4 survivors. With 2 or 3 survivors, get every one.
            </li>
            <li>The game ends when every survivor has escaped, died or is infected. Anyone who escaped has won.</li>
            <li>
              All keycard houses are read out once, at round{" "}
              {Object.entries(ANNOUNCE_ROUND)
                .map(([survivors, round]) => `${round} with ${survivors} survivors`)
                .join(", ")}
              .
            </li>
          </Points>
        </Section>

        <Section index={1}>
          <ol className="grid max-w-prose list-decimal gap-2 pl-6">
            <li>Before rolling, survivors may play items. The Viral may learn and use skills.</li>
            <li>
              Roll 2 dice and use every step. You cannot step on the same node twice in a turn. Infected survivors roll
              1 die.
            </li>
            <li>Or skip, stay put and draw a random event. You cannot skip two rounds in a row.</li>
            <li>Meet a survivor on the way? Give them items or cure them, then keep walking.</li>
            <li>End with more than {HAND_LIMIT} items and you must discard.</li>
          </ol>
        </Section>

        <Section index={2}>
          <ul className="grid gap-3 sm:grid-cols-2">
            {NODES.map(({ kind, name, text }) => (
              <li key={name} className="flex items-start gap-3">
                <NodeDisc kind={kind} className="size-7" />
                <span>
                  <strong>{name}.</strong> {text}
                </span>
              </li>
            ))}
          </ul>
          <Table
            caption="Shortcuts. The Viral needs Pathfinder to use any of them."
            head={["Shortcut", "Cost", "Direction"]}
            rows={SHORTCUTS.map(({ name, cost, way }) => [name, cost, way])}
          />
          <p className="max-w-prose">
            <strong>Luna Pier</strong> is a second board with the same rules and 17 other houses. The wheel lifts you to
            the skywalk, the coaster throws you from Thunder Hill to the south shore, and the ferry waits at the far end
            of the long pier.
          </p>
        </Section>

        <Section index={3}>
          <Points>
            <li>
              Share a node with the Viral and it bites. A weapon blocks the bite and protects everyone on that node.
            </li>
            <li>Whoever blocks chooses where the Viral is pushed. It takes the full distance if it can.</li>
            <li>
              Infected survivors cannot use items or escape. They break obstacles without stopping. In the box they
              cannot enter houses either. See the house rules.
            </li>
            <li>A cured survivor is immune for the rest of the round. The healer starts a fresh turn.</li>
            <li>Vomit always infects. Weapons do not help.</li>
            <li>Bear traps stop only the Viral. Boulders and trees stop anyone. All of them vanish once hit.</li>
          </Points>
        </Section>

        <Section index={4}>
          <p className="max-w-prose">
            Keycards are not in the deck. Each one waits in a house for its owner, and can be traded once found.
          </p>
          <ul className="grid gap-4 sm:grid-cols-2">
            {ITEM_IDS.map((id) => {
              const { name, effect, when, count } = ITEMS[id];
              return (
                <li key={id} className="flex gap-3">
                  <img
                    src={`/cards/${id}.webp`}
                    alt=""
                    loading="lazy"
                    className="w-20 shrink-0 self-start rounded-md border-2 border-black"
                  />
                  <div>
                    <h3 className="text-xl font-bold">{name}</h3>
                    <p>{effect}</p>
                    <p className="text-[#a9b5b0]">
                      {when}. {count} in the deck.
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </Section>

        <Section index={5}>
          <p className="max-w-prose">
            The Viral gains {POINTS_PER_TURN} point each turn and {POINTS_PER_INFECTION} per infection. Each skill costs{" "}
            {SKILL_COST}.
          </p>
          <ul className="grid gap-4 sm:grid-cols-2">
            {SKILL_IDS.map((id) => {
              const { name, effect, requires } = SKILLS[id];
              return (
                <li key={id} className="flex gap-3">
                  <img src={`/skills/${id}.webp`} alt="" width={56} height={56} className="size-14 shrink-0" />
                  <div>
                    <h3 className="text-xl font-bold">{name}</h3>
                    <p>{effect}</p>
                    {requires.length > 0 && (
                      <p className="text-[#a9b5b0]">
                        Needs {requires.map((other) => SKILLS[other].name).join(" and ")}
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </Section>

        <Section index={6}>
          {EVENT_TABLES.map(({ title, rows }) => (
            <Table
              key={title}
              caption={title}
              head={["Event", "What happens", "Chance"]}
              rows={rows.map(({ id, chance }) => [
                EVENT_INFO[id].name,
                EVENT_INFO[id].text,
                `${Math.round(chance * 100)}%`,
              ])}
            />
          ))}
        </Section>

        <Section index={7}>
          <p className="max-w-prose">
            These are not in the box. Switch them when you set up a game. Only the first two are on from the start.
          </p>
          <Points>
            <li>
              <strong>Summoner indoors:</strong> you may use the Summoner from inside a house, and cure whoever arrives.
              The box says you have to stand outside.
            </li>
            <li>
              <strong>Scavengers:</strong> the infected search houses too. They cannot use what they find, but they can
              give it to a friend, and a cure they draw heals them at once. Every other round they may also sniff before
              they roll. Then every survivor knows how far the Viral goes next.
            </li>
            <li>
              <strong>Darkness:</strong> healthy survivors see the Viral only while it is within {SIGHT} steps of one of
              them. After that, a mark shows where it was last seen.
            </li>
            <li>
              <strong>Known keycards:</strong> every keycard house is read out in the first round. Games are shorter.
            </li>
            <li>
              <strong>Quiet nodes:</strong> nothing happens on purple nodes.
            </li>
            <li>
              <strong>Empty shelves:</strong> 28 cards are hidden in the village instead of 50.
            </li>
            <li>
              <strong>Fast mutation:</strong> the Viral gains {POINTS_PER_TURN * 2} points each turn.
            </li>
          </Points>
        </Section>

        <Section index={8}>
          <p>
            Everybody plays on their own screen. The server deals the cards and rolls the dice, so nobody can cheat.
          </p>
          <dl className="grid gap-3">
            {ONLINE.map(({ name, text }) => (
              <div key={name}>
                <dt className="font-bold">{name}</dt>
                <dd>{text}</dd>
              </div>
            ))}
          </dl>
        </Section>
      </div>
    </>
  );
}

/** Answers "what does this card do again?" without scrolling. */
function Lookup() {
  const [question, setQuestion] = useState("");
  const found = findTerms(question);
  return (
    <search className="mt-4 block">
      <label className="flex max-w-md items-center gap-2 rounded-md border-2 border-black bg-night px-3 focus-within:outline-3 focus-within:outline-gate">
        <Icon name="search" className="size-5 text-[#a9b5b0]" />
        <span className="sr-only">Look up a card, skill or event</span>
        <input
          type="search"
          value={question}
          placeholder="Look up a card, skill or event"
          onChange={(event) => setQuestion(event.target.value)}
          className="min-h-12 w-full min-w-0 bg-transparent text-xl outline-none"
        />
      </label>
      {question.trim() !== "" && (
        <ul aria-live="polite" className="mt-3 grid gap-2 sm:grid-cols-2">
          {found.map(({ name, text, section, picture }) => (
            <li key={`${section}-${name}`}>
              <a
                href={`#${section}`}
                className="flex h-full gap-3 rounded-md border-2 border-black bg-night p-3 hover:bg-slate"
              >
                {picture && <img src={picture} alt="" className="w-11 self-start rounded-sm" />}
                <span>
                  <strong className="block text-xl leading-tight">{name}</strong>
                  {text}
                </span>
              </a>
            </li>
          ))}
          {found.length === 0 && <li className="text-xl">Nothing in the rules about that.</li>}
        </ul>
      )}
    </search>
  );
}

function Section({ index, children }: { index: number; children: ReactNode }) {
  const { id, title } = SECTIONS[index]!;
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="grid scroll-mt-20 gap-4">
      <h2 id={`${id}-title`} className="text-3xl font-bold">
        {title}
      </h2>
      {children}
    </section>
  );
}

const Points = ({ children }: { children: ReactNode }) => (
  <ul className="grid max-w-prose list-disc gap-2 pl-6 marker:text-blood">{children}</ul>
);

function Table({ caption, head, rows }: { caption: string; head: string[]; rows: string[][] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-md text-left">
        <caption className="pb-2 text-left text-xl font-bold">{caption}</caption>
        <thead className="text-[#a9b5b0]">
          <tr>
            {head.map((cell) => (
              <th key={cell} scope="col" className="py-1 pr-4 font-semibold">
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([name, ...cells]) => (
            <tr key={name} className="border-t-2 border-slate align-top">
              <th scope="row" className="py-2 pr-4 whitespace-nowrap">
                {name}
              </th>
              {head.slice(1).map((column, i) => (
                <td key={column} className="py-2 pr-4">
                  {cells[i]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
