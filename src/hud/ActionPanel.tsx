import { useEffect, useEffectEvent, useState } from "react";
import type { Action, GameView, ItemId, Player, PlayerId, Survivor, Viral } from "../engine";
import {
  biteable,
  canSkip,
  canSniff,
  canUse,
  companions,
  cureTargets,
  currentPlayer,
  diceCount,
  getPlayer,
  isActive,
  isSurvivor,
  itemTargets,
  legalSteps,
  mayEnter,
  spitTargets,
  survivors,
  weaponsOf,
} from "../engine";
import { Button } from "../ui/Button";
import { DieIcons } from "../ui/DieIcons";
import { Dialog } from "../ui/Dialog";
import { Icon } from "../ui/Icon";
import { Key } from "../ui/Key";
import { Portrait } from "../ui/Portrait";
import { useSettings } from "../ui/settings";
import { useShake } from "../ui/shake";
import { useShortcut } from "../ui/useShortcut";
import { WhyNot } from "../ui/WhyNot";
import type { Advice } from "./advice";
import { Hand } from "./Hand";
import { SKIPPED, whyNotCard, whyNotSniff } from "./reasons";
import { SkillTree } from "./SkillTree";

/** Long enough to stop it with "Stay put". */
const AUTO_ROLL_MS = 1600;

interface PanelProps {
  view: GameView;
  me: Player;
  send: (action: Action) => void;
  /** Tells the player why something is against the rules. */
  refuse: (why: string) => void;
  spitting: boolean;
  setSpitting: (on: boolean) => void;
  /** Takes back the last step. Null when there is none to take back. */
  undo: (() => void) | null;
  advice: Advice | null;
  /** Asks for advice, or has had enough of it. */
  onAdvice: () => void;
}

interface Aim {
  title: string;
  players: readonly Player[];
  pick: (id: PlayerId) => void;
}

export function ActionPanel(props: PanelProps) {
  const { view, me } = props;
  if (view.phase.kind === "defend" && isSurvivor(me)) return <DefendPanel {...props} me={me} />;
  if (view.phase.kind === "push") return <Prompt title="Where does the Viral land?" text="Pick a marked node." />;
  if (view.phase.kind === "discard" && isSurvivor(me)) return <DiscardPanel {...props} me={me} />;
  return (
    <>
      {isSurvivor(me) ? <SurvivorPanel {...props} me={me} /> : <ViralPanel {...props} me={me} />}
      <div className="flex gap-2">
        {props.undo && <UndoButton undo={props.undo} />}
        <Advisor advice={props.advice} onAdvice={props.onAdvice} send={props.send} />
      </div>
    </>
  );
}

/** Whispers what a sharp player would do. A walk shows on the board instead. */
function Advisor({ advice, onAdvice, send }: Pick<PanelProps, "advice" | "onAdvice" | "send">) {
  return (
    <>
      <Button
        className="px-3"
        aria-label="Ask for advice"
        title="Ask for advice"
        aria-pressed={advice !== null}
        onClick={onAdvice}
      >
        <Icon name="bulb" />
      </Button>
      {advice && !advice.path && (
        <output className="animate-rise bg-bone text-ink shadow-ink absolute bottom-full left-1/2 z-10 mb-3 flex w-max max-w-[calc(100vw-1.5rem)] -translate-x-1/2 items-center gap-3 rounded-lg border-2 border-black py-1.5 pr-1.5 pl-4">
          <p className="max-w-96 text-xl leading-tight font-semibold">{advice.text}</p>
          <Button variant="primary" onClick={() => send(advice.action)}>
            Do it
          </Button>
        </output>
      )}
    </>
  );
}

function UndoButton({ undo }: { undo: () => void }) {
  useShortcut("undo", undo);
  return (
    <Button onClick={undo}>
      <Icon name="undo" />
      Step back
      <Key name="undo" />
    </Button>
  );
}

export function Prompt({ title, text }: { title: string; text?: string }) {
  return (
    <div className="max-w-60 grow sm:grow-0">
      <p className="text-2xl leading-tight font-bold">{title}</p>
      {text && <p className="text-bone/75 text-lg leading-tight">{text}</p>}
    </div>
  );
}

function DefendPanel({ view, me, send, refuse }: PanelProps & { me: Survivor }) {
  const weapons = weaponsOf(me);
  return (
    <>
      <Prompt title={`${me.name}, block the bite?`} text="Play a weapon, or take the bite and keep it." />
      <Hand
        survivor={me}
        verb="Swing"
        whyNot={(item) => whyNotCard(view, me, item)}
        onRefuse={refuse}
        onPlay={(item) => {
          const weapon = weapons.find((id) => id === item);
          return weapon ? () => send({ type: "defend", player: me.id, item: weapon }) : null;
        }}
      />
      <Button variant="danger" onClick={() => send({ type: "defend", player: me.id, item: null })}>
        Take the bite
      </Button>
    </>
  );
}

function DiscardPanel({ view, me, send, refuse }: PanelProps & { me: Survivor }) {
  return (
    <>
      <Prompt title="Too many cards" text="Pick one to throw away." />
      <Hand
        survivor={me}
        verb="Discard"
        onPlay={(item) => () => send({ type: "discard", item })}
        whyNot={(item) => whyNotCard(view, me, item)}
        onRefuse={refuse}
      />
    </>
  );
}

function RollButtons({ view, send, refuse }: Pick<PanelProps, "view" | "send" | "refuse">) {
  const dice = diceCount(view);
  const bites = biteable(view).length > 0;
  const roll = () => send({ type: "roll" });
  const stay = () => send({ type: "skip" });
  useShortcut("roll", roll);
  useShake(useSettings().shake, roll);
  useShortcut("stay", canSkip(view) ? stay : () => refuse(SKIPPED));
  return (
    <div className="flex flex-wrap gap-2">
      <Button
        variant="primary"
        className="min-h-14 px-6 text-2xl"
        aria-label={bites ? "Bite" : `Roll ${dice} ${dice === 1 ? "die" : "dice"}`}
        onClick={roll}
      >
        {bites ? "Bite" : "Roll"}
        {!bites && <DieIcons count={dice} />}
        <Key name="roll" />
      </Button>
      {canSkip(view) ? (
        <Button className="min-h-14" title="Stay put and draw a random event" onClick={stay}>
          Stay put
          <Key name="stay" />
        </Button>
      ) : (
        <WhyNot why={SKIPPED} className="min-h-14" align="right">
          Stay put
        </WhyNot>
      )}
    </div>
  );
}

function SurvivorPanel({ view, me, send, refuse }: PanelProps & { me: Survivor }) {
  const [aim, setAim] = useState<Aim | null>(null);
  const [trading, setTrading] = useState(false);
  const ready = view.phase.kind === "ready";
  const friends = companions(view);
  const patients = cureTargets(view);

  const play = (item: ItemId) => {
    if (item === "cure" && patients.length > 0) {
      const cure = (target: PlayerId) => send({ type: "cure", target });
      if (patients.length === 1) return () => cure(patients[0]!.id);
      return () => setAim({ title: "Cure whom?", players: patients, pick: cure });
    }
    if (!canUse(view, item)) return null;
    const targets = itemTargets(view, item);
    if (targets.length === 0) return () => send({ type: "use", item });
    const title = item === "swapper" ? "Swap places with whom?" : "Summon whom?";
    return () => setAim({ title, players: targets, pick: (target) => send({ type: "use", item, target }) });
  };

  const nose = ready && canSniff(view, me);
  const { autoRoll } = useSettings();
  // Somebody without cards, friends or patients here has nothing to decide before the dice.
  const rollNow = autoRoll && ready && me.items.length === 0 && friends.length === 0 && !nose;
  const roll = useEffectEvent(() => send({ type: "roll" }));
  useEffect(() => {
    if (!rollNow) return;
    const timer = setTimeout(() => roll(), AUTO_ROLL_MS);
    return () => clearTimeout(timer);
  }, [rollNow]);

  const canTrade = friends.length > 0 && me.items.length + me.keycards > 0;
  const walking = view.phase.kind === "moving";
  const mustEnd = walking && legalSteps(view).length === 0;

  useShortcut("end", mustEnd ? () => send({ type: "end" }) : null);

  return (
    <>
      <Hand survivor={me} onPlay={play} whyNot={(item) => whyNotCard(view, me, item)} onRefuse={refuse} />
      {walking && !mustEnd && me.items.length + me.keycards === 0 && (
        <p className="text-bone/75 hidden grow text-lg leading-tight phone:block">Tap a glowing node, near or far.</p>
      )}
      <div className="flex flex-wrap gap-2">
        {ready && <RollButtons view={view} send={send} refuse={refuse} />}
        {ready &&
          me.infected &&
          mayEnter(view, me) &&
          (nose ? (
            <Button
              className="min-h-14"
              title="Learn how far the Viral goes next"
              onClick={() => send({ type: "sniff" })}
            >
              <Icon name="nose" className="size-6 phone:hidden" />
              Sniff
            </Button>
          ) : (
            <WhyNot why={whyNotSniff(view)} className="min-h-14" align="right">
              Sniff
            </WhyNot>
          ))}
        {canTrade && <Button onClick={() => setTrading(true)}>Give a card</Button>}
        {mustEnd && (
          <Button variant="primary" onClick={() => send({ type: "end" })}>
            End turn
            <Key name="end" />
          </Button>
        )}
      </div>
      {aim && <AimDialog aim={aim} onClose={() => setAim(null)} />}
      {trading && canTrade && (
        <TradeDialog
          me={me}
          friends={friends}
          onGive={(target, what) => {
            send({ type: "give", target, what });
            setTrading(false);
          }}
          onClose={() => setTrading(false)}
        />
      )}
    </>
  );
}

function AimDialog({ aim, onClose }: { aim: Aim; onClose: () => void }) {
  return (
    <Dialog title={aim.title} onClose={onClose}>
      <ul className="grid gap-2">
        {aim.players.map((player) => (
          <li key={player.id}>
            <Button
              className="w-full justify-start"
              onClick={() => {
                aim.pick(player.id);
                onClose();
              }}
            >
              <Portrait player={player} className="my-1 size-11" />
              {player.name}
            </Button>
          </li>
        ))}
      </ul>
    </Dialog>
  );
}

interface TradeDialogProps {
  me: Survivor;
  friends: readonly Survivor[];
  onGive: (target: PlayerId, what: ItemId | "keycard") => void;
  onClose: () => void;
}

function TradeDialog({ me, friends, onGive, onClose }: TradeDialogProps) {
  const [target, setTarget] = useState(friends[0]!.id);
  const options: (ItemId | "keycard")[] = [...(me.keycards > 0 ? (["keycard"] as const) : []), ...new Set(me.items)];
  return (
    <Dialog title="Give a card" onClose={onClose}>
      <fieldset className="mb-4 flex flex-wrap gap-2">
        <legend className="mb-1">To</legend>
        {friends.map((friend) => (
          <Button
            key={friend.id}
            aria-pressed={friend.id === target}
            variant={friend.id === target ? "primary" : "ghost"}
            onClick={() => setTarget(friend.id)}
          >
            {friend.name}
          </Button>
        ))}
      </fieldset>
      <ul className="flex flex-wrap gap-2">
        {options.map((what) => (
          <li key={what}>
            <button type="button" onClick={() => onGive(target, what)} aria-label={`Give ${what}`}>
              <img
                src={`/cards/${what}.webp`}
                alt=""
                className="hover:border-gate w-24 rounded-md border-2 border-black"
              />
            </button>
          </li>
        ))}
      </ul>
    </Dialog>
  );
}

function ViralPanel({ view, me, send, refuse, spitting, setSpitting }: PanelProps & { me: Viral }) {
  const [open, setOpen] = useState<"skills" | "peek" | null>(null);
  const ready = view.phase.kind === "ready";
  const isMine = currentPlayer(view).id === me.id;
  const peeked = view.flags.peeked ? getPlayer(view, view.flags.peeked) : null;

  return (
    <>
      <div className="mr-auto [.flex-row-reverse>&]:mr-0 [.flex-row-reverse>&]:ml-auto flex flex-wrap items-center gap-2">
        <Button onClick={() => setOpen("skills")}>Mutations ({me.points})</Button>
        {ready && me.rats > 0 && (
          <Button onClick={() => send({ type: "eat-rat" })}>
            <img src="/tokens/rat.webp" alt="" className="size-8" /> Eat rat ({me.rats})
          </Button>
        )}
        {ready &&
          me.skills.includes("acidReflux") &&
          !view.flags.spat &&
          (spitTargets(view).length === 0 ? (
            <WhyNot why="There is no empty node next to you.">Spit acid</WhyNot>
          ) : (
            <Button
              aria-pressed={spitting}
              variant={spitting ? "primary" : "ghost"}
              onClick={() => setSpitting(!spitting)}
            >
              {spitting ? "Pick a node" : "Spit acid"}
            </Button>
          ))}
        {ready && me.skills.includes("mindsEye") && !peeked && (
          <Button onClick={() => setOpen("peek")}>Read a mind</Button>
        )}
      </div>
      {ready && <RollButtons view={view} send={send} refuse={refuse} />}
      {peeked && isSurvivor(peeked) && (
        <p className="bg-slate rounded-md border-2 border-black px-3 py-1.5">
          {peeked.name} holds {peeked.items.length > 0 ? peeked.items.join(", ") : "nothing"}.
        </p>
      )}
      {open === "skills" && (
        <SkillTree
          viral={me}
          canSpend={ready && isMine}
          onLearn={(skill) => send({ type: "learn", skill })}
          onClose={() => setOpen(null)}
        />
      )}
      {open === "peek" && (
        <AimDialog
          aim={{
            title: "Whose hand do you want to see?",
            players: survivors(view).filter(isActive),
            pick: (target) => send({ type: "peek", target }),
          }}
          onClose={() => setOpen(null)}
        />
      )}
    </>
  );
}
