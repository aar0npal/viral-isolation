import type { ReactNode } from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { NodeId } from "../board/board";
import { getNode } from "../board/board";
import type { Action, GameView, LogEntry, Player, PlayerId } from "../engine";
import {
  chanceOfVisit,
  currentPlayer,
  isSurvivor,
  legalSteps,
  pushTargets,
  routes,
  spitTargets,
  viral,
  viralStepsTo,
} from "../engine";
import type { Choice } from "../scene/GameScene";
import { GameScene } from "../scene/GameScene";
import type { CameraMoves } from "../scene/CameraRig";
import type { Shutter } from "../scene/Shutter";
import type { Setup } from "../session/save";
import { CHAPTERS, findChapter } from "../session/story";
import type { Session } from "../session/session";
import { Button } from "../ui/Button";
import { Icon } from "../ui/Icon";
import { Loading } from "../ui/Loading";
import { Portrait } from "../ui/Portrait";
import { useSettings } from "../ui/settings";
import { useShortcut } from "../ui/useShortcut";
import { useTitle } from "../ui/useTitle";
import { ActionPanel, Prompt } from "./ActionPanel";
import { Banner } from "./Banner";
import { Captions } from "./Captions";
import { Coach } from "./Coach";
import { Feed } from "./Feed";
import { FoundCard } from "./Find";
import { Legend } from "./Legend";
import { lineFor } from "./lines";
import { Log } from "./Log";
import { Menu } from "./Menu";
import { MoveList } from "./MoveList";
import { PhotoMode } from "./PhotoMode";
import { PlayerCard } from "./PlayerCard";
import { Results } from "./Results";
import { RollTotal } from "./RollTotal";
import { RoundCard } from "./RoundCard";
import { SecretFound } from "./SecretFound";
import { TurnBar } from "./TurnBar";
import { TurnCard } from "./TurnCard";
import { TurnStatus } from "./TurnStatus";
import { dangerLevel, useSnapshot, useStory } from "./useSession";
import { ViewControls } from "./ViewControls";
import { useLinger } from "./useLinger";
import { useRoll } from "./useRoll";
import { useWakeLock } from "./useWakeLock";
import { useWalk } from "./useWalk";

interface GameScreenProps {
  session: Session;
  /** The village is on screen, so the game may begin. */
  onReady?: () => void;
  onAgain: (() => void) | null;
  onLeave: () => void;
  /** Stands in for the action bar when nobody plays, as in a replay. */
  controls?: ReactNode;
  /** Where to watch this game again, once it is over. */
  replay?: string;
  setup?: Setup;
  /** Where everybody has walked, for a replay. */
  paths?: ReadonlyMap<PlayerId, readonly NodeId[]> | undefined;
}

/** What the acting player may click on the board. */
function choiceFor(view: GameView, spitting: boolean): Choice | null {
  if (view.phase.kind === "moving") {
    return {
      from: currentPlayer(view).pos,
      nodes: legalSteps(view).map((link) => link.to),
      routes: routes(view),
      color: "#ffe27a",
    };
  }
  if (view.phase.kind === "push") return { from: viral(view).pos, nodes: pushTargets(view), color: "#ff6a5e" };
  if (spitting && view.phase.kind === "ready")
    return { from: currentPlayer(view).pos, nodes: spitTargets(view), color: "#6fe04f" };
  return null;
}

/** The camera watches the last step of a turn before it moves on. */
const LAST_STEP_MS = 850;

/** Houses within this roll but more than one step away. */
const farHouses = ({ nodes, routes: ways }: Choice) =>
  [...(ways?.keys() ?? [])].filter((node) => !nodes.includes(node) && getNode(node).kind === "house");

/** Moments that shake the table. */
const isHeavy = (entry: LogEntry | undefined) =>
  entry?.type === "infect" || entry?.type === "kill" || (entry?.type === "event" && entry.event === "earthquake");

/** Moments worth watching up close. */
type Drama = "event" | "infect" | "kill" | "block" | "blocked" | "escape";
const DRAMA: ReadonlySet<string> = new Set<Drama>(["event", "infect", "kill", "block", "blocked", "escape"]);
const isDrama = (entry: LogEntry): entry is Extract<LogEntry, { player: string }> => DRAMA.has(entry.type);

export function GameScreen({ session, onReady, onAgain, onLeave, controls, replay, setup, paths }: GameScreenProps) {
  const { view, acting, notice, connected } = useSnapshot(session);
  const story = useStory(session);
  const banner = story?.entry;
  const { walking, walk } = useWalk(session);
  const { roll, rolling } = useRoll(view);
  const followed = useLinger(view ? currentPlayer(view).id : null, LAST_STEP_MS);
  const [firstRoll] = useState(roll?.id);
  const [spitting, setSpitting] = useState(false);
  const [looking, setLooking] = useState<NodeId | null>(null);
  const [inspected, setInspected] = useState<string | null>(null);
  const [recenter, setRecenter] = useState(0);
  const [overview, setOverview] = useState(false);
  const [photo, setPhoto] = useState(false);
  const [film, setFilm] = useState("none");
  const camera = useRef<Shutter>(null);
  const moves = useRef<CameraMoves>(null);
  const [showLog, setShowLog] = useState(false);
  /** The person last known to hold the device, when several share it. */
  const [holder, setHolder] = useState<string | null>(null);
  const { captions, leftHanded } = useSettings();
  useWakeLock();
  useShortcut("board", () => setOverview(!overview));
  useShortcut("log", () => setShowLog(!showLog));

  const [loading, setLoading] = useState<"yes" | "fading" | "no">("yes");
  const showVillage = useCallback(() => {
    setLoading("fading");
    onReady?.();
  }, [onReady]);

  // The tab tells people who looked away that the game waits for them.
  useTitle(!view ? null : acting ? "Your turn" : view.phase.kind === "over" ? "Game over" : `Round ${view.round}`);

  if (!view) return <Loading label="Joining the game" />;

  const active = currentPlayer(view);
  const me: Player | null = acting ? view.players[acting]! : null;
  const shared = session.mode === "local" && Object.values(view.players).filter((player) => !player.bot).length > 1;
  const mustPass = shared && me !== null && me.id !== holder;
  const choice = me && !mustPass && !walking && !rolling && !photo ? choiceFor(view, spitting) : null;
  const send = (action: Action) => {
    setSpitting(false);
    setInspected(null);
    setLooking(null);
    session.send(action);
  };
  const pick = (node: NodeId) => {
    setLooking(null);
    if (view.phase.kind === "moving") walk(choice?.routes?.get(node) ?? []);
    else if (view.phase.kind === "push") send({ type: "push", to: node });
    else send({ type: "spit", node });
  };
  const inspect = (player: Player) => {
    setInspected(inspected === player.id ? null : player.id);
    setLooking(player.pos);
    setRecenter((n) => n + 1);
  };
  const viewer = view.viewer ? view.players[view.viewer]! : null;
  const threat = viewer && isSurvivor(viewer) && !viewer.infected ? viralStepsTo(view, viewer.pos) : null;
  const risk = threat !== null && viewer && !view.viralHidden ? chanceOfVisit(view, viewer.pos) : 0;
  // A new card always goes to the end of the hand.
  const found =
    banner?.type === "house" && banner.found !== "nothing" && viewer?.id === banner.player && isSurvivor(viewer)
      ? banner.found === "keycard"
        ? "keycard"
        : viewer.items.at(-1)
      : undefined;
  const lastTurn = view.log.findLast((entry) => entry.type === "turn");
  const spoken = view.log.slice(-6).flatMap((entry) => {
    const line = lineFor(entry, view);
    return line ? [{ id: entry.id, who: line.who.id, text: line.text }] : [];
  });
  const speech = spoken.at(-1) ?? null;
  // The camera stays with them while the story is told, even if the next turn has begun.
  const drama = banner && isDrama(banner) ? view.players[banner.player]!.pos : null;
  const focus =
    looking ?? drama ?? (view.phase.kind === "push" ? viral(view).pos : (view.players[followed ?? ""] ?? active).pos);

  return (
    <main className="relative h-dvh overflow-hidden select-none">
      <div className="absolute inset-0 isolate" style={{ filter: photo ? film : undefined }}>
        <GameScene
          state={view}
          choice={choice}
          onPick={pick}
          onInspect={inspect}
          focus={focus}
          recenter={recenter}
          overview={overview}
          begun={loading !== "yes"}
          jolt={banner && isHeavy(banner) ? banner.id : 0}
          activeId={active.id}
          speech={speech}
          onReady={showVillage}
          shutter={camera}
          moves={moves}
          paths={paths}
        />
      </div>

      {viewer?.role === "viral" && view.phase.kind !== "over" && (
        <div
          aria-hidden
          className="animate-fade pointer-events-none absolute inset-0 bg-radial from-transparent from-45% to-[#2f7a1f]/45"
        />
      )}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-radial from-transparent from-50% to-[#c4161c] transition-opacity duration-700"
        style={{ opacity: dangerLevel(view) * 0.45 }}
      />
      {me && !mustPass && loading === "no" && (
        <div
          aria-hidden
          key={lastTurn?.id}
          className={`animate-glow pointer-events-none absolute inset-0 border-4 ${me.role === "viral" ? "border-virus" : "border-gate"}`}
        />
      )}
      {loading !== "no" && (
        <Loading solid label="Setting up the village" done={loading === "fading"} onGone={() => setLoading("no")}>
          {setup?.chapter && <ChapterCard id={setup.chapter} />}
          <LineUp view={view} />
        </Loading>
      )}

      {photo && <PhotoMode camera={camera} film={film} onFilm={setFilm} onClose={() => setPhoto(false)} />}
      <div className={photo ? "hidden" : "contents"}>
        <header className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-2 sm:p-3">
          <div className="pointer-events-auto grid gap-2">
            <TurnBar view={view} onFocus={inspect} />
            <p className="bg-night/85 flex w-fit max-w-[calc(100vw-4.5rem)] rounded-md px-2 py-0.5 flex-wrap items-center gap-x-3 text-xl leading-tight font-bold sm:max-w-none">
              Round {view.round}
              {threat !== null && !mustPass && view.phase.kind !== "over" && (
                <span className={threat <= 7 ? "text-[#ff8a86]" : "text-bone/75"}>
                  Viral {view.viralHidden && "last seen "}
                  {threat} {threat === 1 ? "step" : "steps"} away
                  {risk > 0 && `, ${Math.max(1, Math.round(risk * 100))}% risk`}
                </span>
              )}
              {view.rain && <span className="text-[#9fd0e0]">Rain: steps halved</span>}
              {view.gateOpen && <span className="text-gate">Gate open</span>}
            </p>
            {!inspected && !showLog && loading === "no" && (
              <div className="max-sm:mt-15">
                <Feed view={view} onOpen={() => setShowLog(true)} />
              </div>
            )}
            {inspected && (
              <div className="max-sm:mt-15">
                <PlayerCard player={view.players[inspected]!} view={view} onClose={() => setInspected(null)} />
              </div>
            )}
          </div>
          <div className="pointer-events-auto flex gap-2 max-sm:flex-col-reverse">
            <Button
              className="min-w-11 px-2.5"
              aria-label="Show the whole board"
              aria-pressed={overview}
              variant={overview ? "primary" : "ghost"}
              onClick={() => setOverview(!overview)}
            >
              <Icon name="board" />
            </Button>
            <Button
              className="min-w-11 px-2.5"
              aria-label="Game log"
              aria-expanded={showLog}
              onClick={() => setShowLog(!showLog)}
            >
              <Icon name="list" />
            </Button>
            <Menu code={session.code} onPhoto={() => setPhoto(true)} onLeave={onLeave} />
          </div>
        </header>

        {loading === "no" && view.phase.kind !== "over" && (
          <div className="pointer-events-none absolute inset-x-0 top-28 flex justify-center px-3 sm:top-3 sm:max-lg:top-25">
            {!mustPass && <TurnStatus view={view} me={me} shared={shared} />}
          </div>
        )}

        {found && banner?.type === "house" && (
          <FoundCard key={banner.id} find={banner} card={found} time={story!.time} />
        )}
        {me &&
          !mustPass &&
          !banner &&
          me.id === active.id &&
          view.phase.kind === "ready" &&
          loading === "no" &&
          lastTurn && <TurnCard key={lastTurn.id} player={me} view={view} />}
        {roll && !rolling && roll.id !== firstRoll && <RollTotal key={roll.id} roll={roll} view={view} />}
        <RoundCard view={view} />
        <SecretFound />
        <Notice notice={notice} connected={connected} />

        <footer className="bg-night/95 absolute inset-x-0 bottom-0 not-empty:border-t-2 border-black">
          {overview && !banner && <Legend />}
          {!showLog && (
            <div
              className={`absolute bottom-full mb-2 short:hidden sm:mb-3 ${leftHanded ? "left-2 sm:left-3" : "right-2 sm:right-3"}`}
            >
              <ViewControls
                camera={moves}
                onCentre={() => {
                  setLooking(null);
                  setOverview(false);
                  setRecenter((n) => n + 1);
                }}
              />
            </div>
          )}
          {captions && <Captions />}
          {story && !found && (
            <Banner key={story.entry.id} entry={story.entry} view={view} time={story.time} onClose={story.close} />
          )}
          {me && !mustPass && !banner && !overview && <Coach view={view} me={me} />}
          {choice && <MoveList nodes={[...choice.nodes, ...farHouses(choice)]} from={focus} onPick={pick} />}
          {(controls || me || session.canFinish) && (
            <div
              className={`mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-5 gap-y-2 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] ${leftHanded ? "flex-row-reverse" : ""}`}
            >
              {controls ??
                (me ? (
                  mustPass ? (
                    <PassPrompt player={me} onTake={() => setHolder(me.id)} />
                  ) : (
                    <ActionPanel
                      key={me.id}
                      view={view}
                      me={me}
                      send={send}
                      spitting={spitting}
                      setSpitting={setSpitting}
                      undo={session.canUndo && !walking ? () => session.undo?.() : null}
                    />
                  )
                ) : (
                  <Button className="mx-auto" onClick={() => session.finish?.()}>
                    <Icon name="next" />
                    Skip to the end
                  </Button>
                ))}
            </div>
          )}
        </footer>
        {showLog && <Log view={view} onClose={() => setShowLog(false)} />}
      </div>

      {view.phase.kind === "over" && !banner && !controls && (
        <Results view={view} replay={replay} setup={setup} onAgain={onAgain} onLeave={onLeave} />
      )}
    </main>
  );
}

/** Introduces everybody in turn order while the village loads. */
function LineUp({ view }: { view: GameView }) {
  return (
    <ol className="flex justify-center gap-3 landscape:justify-start" aria-label="Players in turn order">
      {view.order.map((id, i) => (
        <li key={id} className="animate-deal w-14" style={{ animationDelay: `${300 + i * 130}ms` }}>
          <Portrait player={view.players[id]!} className="size-14" />
          <p className="truncate text-center text-base">{view.players[id]!.name}</p>
        </li>
      ))}
    </ol>
  );
}

/** Reminds you where the story stands while the village loads. */
function ChapterCard({ id }: { id: string }) {
  const chapter = findChapter(id);
  return (
    chapter && (
      <div className="animate-rise">
        <h1 className="font-title text-gate text-4xl leading-none">
          {CHAPTERS.indexOf(chapter) + 1}. {chapter.title}
        </h1>
      </div>
    )
  );
}

/** Hides the next hand until the right person holds the device. */
function PassPrompt({ player, onTake }: { player: Player; onTake: () => void }) {
  return (
    <div className="animate-rise flex w-full items-center gap-3">
      <Portrait player={player} className="size-14" />
      <Prompt title={`Pass to ${player.name}`} text="Everybody else, look away." />
      <Button variant="primary" className="ml-auto min-h-14" onClick={onTake}>
        I am {player.name}
      </Button>
    </div>
  );
}

function Notice({ notice, connected }: { notice: { text: string } | null; connected: boolean }) {
  const [hidden, setHidden] = useState<object | null>(null);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setHidden(notice), 3200);
    return () => clearTimeout(timer);
  }, [notice]);
  const text = connected ? (notice && notice !== hidden ? notice.text : null) : "Connection lost. Reconnecting…";
  return (
    <output className="absolute inset-x-0 top-28 flex justify-center px-4">
      {text && (
        <p className="bg-gate shadow-ink rounded-md border-2 border-black px-4 py-2 text-xl font-semibold text-black">
          {text}
        </p>
      )}
    </output>
  );
}
