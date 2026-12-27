import type { VillageLook } from "../session/villages";
import type { ReactNode } from "react";
import { useCallback, useRef, useState } from "react";
import type { NodeId } from "../board/board";
import { getNode } from "../board/board";
import type { Action, Find, GameView, LogEntry, Player, PlayerId } from "../engine";
import { currentPlayer, isSurvivor, legalSteps, mapOf, pushTargets, routes, spitTargets, viral } from "../engine";
import type { Choice } from "../scene/GameScene";
import { GameScene } from "../scene/GameScene";
import type { CameraMoves } from "../scene/CameraRig";
import type { Shutter } from "../scene/Shutter";
import type { Setup } from "../session/setup";
import type { Session } from "../session/session";
import { Button } from "../ui/Button";
import { Icon } from "../ui/Icon";
import { Loading } from "../ui/Loading";
import { useSettings } from "../ui/settings";
import { useShortcut } from "../ui/useShortcut";
import { useTitle } from "../ui/useTitle";
import { ActionPanel } from "./ActionPanel";
import { ChapterCard, LineUp } from "./Arrival";
import { Banner } from "./Banner";
import { Captions } from "./Captions";
import { Coach } from "./Coach";
import { Edges } from "./Edges";
import { Feed } from "./Feed";
import { FoundCard } from "./Find";
import { Legend } from "./Legend";
import { lineFor, witnessFor } from "./lines";
import { Log } from "./Log";
import { Menu } from "./Menu";
import { MoveList } from "./MoveList";
import { Notice } from "./Notice";
import { PassPrompt } from "./PassPrompt";
import { PhotoMode } from "./PhotoMode";
import { PlayerCard } from "./PlayerCard";
import { whyNotNode } from "./reasons";
import { Refusal } from "./Refusal";
import { Results } from "./Results";
import { RollTotal } from "./RollTotal";
import { RoundCard } from "./RoundCard";
import { RoundLine } from "./RoundLine";
import { SecretFound } from "./SecretFound";
import { Shouts } from "./Shouts";
import { Ticker } from "./Ticker";
import { TurnBar } from "./TurnBar";
import { TurnCard } from "./TurnCard";
import { TurnStatus } from "./TurnStatus";
import { useSnapshot, useStory } from "./useSession";
import { WalkPrompt } from "./WalkPrompt";
import { ViewControls } from "./ViewControls";
import { useAdvice } from "./useAdvice";
import { useCallBack } from "./useCallBack";
import { useLinger } from "./useLinger";
import { useRoll } from "./useRoll";
import { useWakeLock } from "./useWakeLock";
import { useWalk } from "./useWalk";

interface GameScreenProps {
  session: Session;
  /** The village is on screen, so the game may begin. */
  onReady?: () => void;
  onAgain: (() => void) | null;
  /** Begins this very game again, before it is over. */
  onRestart?: (() => void) | null;
  /** Lets others in, where only the host can. */
  onInvite?: (() => void) | null | undefined;
  onLeave: () => void;
  /** Stands in for the action bar when nobody plays, as in a replay. */
  controls?: ReactNode;
  /** Where to watch this game again, once it is over. */
  replay?: string;
  setup?: Setup;
  /** Dresses the village for another day than today. */
  day?: string | undefined;
  /** What the village wears, instead of what the settings say. */
  look?: VillageLook | undefined;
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

const FIND_CAPTIONS: Partial<Record<Find, string>> = { keycard: "Your keycard", cure: "You are healthy again!" };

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

export function GameScreen({
  session,
  onReady,
  onAgain,
  onRestart,
  onInvite,
  onLeave,
  controls,
  replay,
  setup,
  day,
  look,
  paths,
}: GameScreenProps) {
  const { view, acting, notice, connected, shout, audience, clock, away, again } = useSnapshot(session);
  const story = useStory(session);
  const banner = story?.entry;
  const { walking, walk } = useWalk(session);
  const { roll, rolling } = useRoll(view);
  const followed = useLinger(view ? currentPlayer(view).id : null, LAST_STEP_MS);
  const [firstRoll] = useState(roll?.id);
  const [spitting, setSpitting] = useState(false);
  /** A far node tapped on a touch screen. The walk starts when they confirm it. */
  const [aimed, setAimed] = useState<NodeId | null>(null);
  /** Why the last thing they tried is against the rules. */
  const [refusal, setRefusal] = useState<{ id: number; why: string } | null>(null);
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
  const { advice, toggle: toggleAdvice, stop: stopAdvice } = useAdvice(view, acting);
  useWakeLock();
  useCallBack(session);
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
  const options = me && !mustPass && !walking && !rolling && !photo ? choiceFor(view, spitting) : null;
  // A finger that points elsewhere wins over the tip.
  const tip = options?.routes && !aimed ? advice?.path : undefined;
  const goal = tip?.at(-1) ?? aimed;
  // The tip may take a longer way round, past a friend or away from the Viral.
  const choice = tip && options?.routes ? { ...options, routes: new Map([...options.routes, [goal!, tip]]) } : options;
  const way = (goal && choice?.routes?.get(goal)) || null;
  const refuse = (why: string) => setRefusal((last) => ({ id: (last?.id ?? 0) + 1, why }));
  // Only somebody whose decision it is can break a rule.
  const mayTry = me !== null && !mustPass && !walking && !rolling && !photo && !banner && loading === "no";
  const send = (action: Action) => {
    setRefusal(null);
    setAimed(null);
    setSpitting(false);
    setInspected(null);
    setLooking(null);
    session.send(action);
  };
  const pick = (node: NodeId) => {
    setLooking(null);
    setAimed(null);
    setRefusal(null);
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
  const gift = banner?.type === "give" && viewer?.id === banner.target ? banner : null;
  // A new card always goes to the end of the hand.
  const found =
    banner?.type === "house" && banner.found !== "nothing" && viewer?.id === banner.player && isSurvivor(viewer)
      ? banner.found === "item"
        ? viewer.items.at(-1)
        : banner.found
      : undefined;
  const lastTurn = view.log.findLast((entry) => entry.type === "turn");
  // Only the latest moment is worth words, from whoever it happened to and one who saw it.
  const speech =
    view.log
      .slice(-6)
      .map((entry) =>
        [lineFor(entry, view), witnessFor(entry, view)].flatMap((line) =>
          line ? [{ id: entry.id, who: line.who.id, text: line.text }] : [],
        ),
      )
      .findLast((lines) => lines.length > 0) ?? [];
  // The camera stays with them while the story is told, even if the next turn has begun.
  const drama = banner && isDrama(banner) ? view.players[banner.player]!.pos : null;
  // Halfway along the tip, both ends of the walk are in the picture.
  const halfway = tip?.[Math.floor((tip.length - 1) / 2)];
  const stage = view.phase.kind === "push" ? viral(view).pos : (view.players[followed ?? ""] ?? active).pos;
  const focus = looking ?? drama ?? halfway ?? stage;

  return (
    <main className="relative h-dvh overflow-hidden select-none">
      <div className="absolute inset-0 isolate" style={{ filter: photo ? film : undefined }}>
        <GameScene
          state={view}
          choice={choice}
          onPick={pick}
          aim={way && goal}
          onAim={setAimed}
          onForbidden={
            mayTry
              ? (node) => {
                  const why = whyNotNode(view, me, node, spitting);
                  if (why) refuse(why);
                }
              : null
          }
          onInspect={inspect}
          focus={focus}
          mine={focus === me?.pos}
          recenter={recenter}
          overview={overview}
          begun={loading !== "yes"}
          jolt={banner && isHeavy(banner) ? banner.id : 0}
          activeId={active.id}
          speech={shout ? [shout, ...speech.filter((line) => line.who !== shout.who)] : speech}
          onReady={showVillage}
          shutter={camera}
          moves={moves}
          paths={paths}
          day={day}
          look={look}
        />
      </div>

      <Edges view={view} turn={me && !mustPass && loading === "no" ? me : null} />
      {loading !== "no" && (
        <Loading
          solid
          label={mapOf(view).id === "pier" ? "Lighting up the pier" : "Setting up the village"}
          done={loading === "fading"}
          onGone={() => setLoading("no")}
        >
          {setup?.chapter && <ChapterCard id={setup.chapter} />}
          <LineUp view={view} />
        </Loading>
      )}

      {photo && <PhotoMode camera={camera} film={film} onFilm={setFilm} onClose={() => setPhoto(false)} />}
      <div className={photo ? "hidden" : "contents"}>
        <header className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-2 sm:p-3">
          <div className="pointer-events-auto grid min-w-0 gap-2">
            <TurnBar view={view} shout={shout} away={away} onFocus={inspect} />
            <RoundLine view={view} secret={mustPass} audience={audience} />
            {!inspected && !showLog && loading === "no" && (
              <div className="phone:hidden">
                <Feed view={view} onOpen={() => setShowLog(true)} />
              </div>
            )}
            {inspected && (
              <div>
                <PlayerCard player={view.players[inspected]!} view={view} onClose={() => setInspected(null)} />
              </div>
            )}
          </div>
          <div className="pointer-events-auto flex gap-2 max-sm:flex-col-reverse">
            <Button
              className="min-w-11 px-2.5 phone:hidden"
              aria-label="Show the whole board"
              aria-pressed={overview}
              variant={overview ? "primary" : "ghost"}
              onClick={() => setOverview(!overview)}
            >
              <Icon name="board" />
            </Button>
            <Button
              className="min-w-11 px-2.5 phone:hidden"
              aria-label="Game log"
              aria-expanded={showLog}
              onClick={() => setShowLog(!showLog)}
            >
              <Icon name="list" />
            </Button>
            {session.shout && !session.watching && <Shouts onShout={(words) => session.shout?.(words)} />}
            <Menu
              code={session.code}
              rules={view.rules}
              onRestart={onRestart ?? null}
              onInvite={onInvite ?? null}
              onPhoto={() => setPhoto(true)}
              onLeave={onLeave}
            />
          </div>
        </header>

        {loading === "no" && view.phase.kind !== "over" && (
          <div
            className={`pointer-events-none absolute inset-x-0 top-28 flex justify-center px-3 sm:top-3 ${view.order.length > 3 ? "sm:max-[96rem]:top-25" : "sm:max-lg:top-25"}`}
          >
            {!mustPass && <TurnStatus view={view} me={me} shared={shared} clock={clock} />}
          </div>
        )}

        {found && banner?.type === "house" && (
          <FoundCard
            key={banner.id}
            card={found}
            caption={FIND_CAPTIONS[banner.found] ?? `In house ${banner.house}`}
            time={story!.time}
          />
        )}
        {gift && (
          <FoundCard
            key={gift.id}
            card={gift.what}
            caption={`A gift from ${view.players[gift.player]!.name}`}
            giver={view.players[gift.player]}
            time={story!.time}
          />
        )}
        {me &&
          !mustPass &&
          !banner &&
          me.id === active.id &&
          view.phase.kind === "ready" &&
          loading === "no" &&
          lastTurn && <TurnCard key={lastTurn.id} player={me} view={view} />}
        {roll && !rolling && !gift && roll.id !== firstRoll && <RollTotal key={roll.id} roll={roll} view={view} />}
        <RoundCard view={view} />
        <SecretFound />
        <Notice notice={notice} connected={connected} />
        {refusal && me && <Refusal key={refusal.id} why={refusal.why} onClose={() => setRefusal(null)} />}

        <footer className="bg-night/95 absolute inset-x-0 bottom-0 not-empty:border-t-2 border-black">
          {overview && !banner && <Legend />}
          {!showLog && view.phase.kind !== "over" && <Ticker view={view} onOpen={() => setShowLog(true)} />}
          {!showLog && (
            <div
              className={`absolute bottom-full mb-2 short:hidden sm:mb-3 ${leftHanded ? "left-2 sm:left-3" : "right-2 sm:right-3"}`}
            >
              <ViewControls
                camera={moves}
                overview={overview}
                onOverview={() => setOverview(!overview)}
                onCentre={() => {
                  setLooking(null);
                  setOverview(false);
                  setRecenter((n) => n + 1);
                }}
              />
            </div>
          )}
          {captions && <Captions />}
          {story && !found && !gift && (
            <Banner key={story.entry.id} entry={story.entry} view={view} time={story.time} onClose={story.close} />
          )}
          {me && !mustPass && !banner && !overview && <Coach view={view} me={me} />}
          {choice && <MoveList nodes={[...choice.nodes, ...farHouses(choice)]} from={stage} onPick={pick} />}
          {(controls || me || session.canFinish) && (
            <div
              className={`mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-5 gap-y-2 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] ${leftHanded ? "flex-row-reverse" : ""}`}
            >
              {controls ??
                (me ? (
                  mustPass ? (
                    <PassPrompt player={me} onTake={() => setHolder(me.id)} />
                  ) : way ? (
                    <WalkPrompt
                      steps={way.length}
                      tip={tip && advice?.text}
                      onWalk={() => pick(way.at(-1)!)}
                      onCancel={() => {
                        setAimed(null);
                        stopAdvice();
                      }}
                    />
                  ) : (
                    <ActionPanel
                      key={me.id}
                      view={view}
                      me={me}
                      send={send}
                      refuse={refuse}
                      advice={advice}
                      onAdvice={toggleAdvice}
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
        <Results
          view={view}
          replay={replay}
          setup={setup}
          onAgain={onAgain}
          again={again}
          onAsk={onAgain || session.watching ? undefined : session.askAgain?.bind(session)}
          onLeave={onLeave}
        />
      )}
    </main>
  );
}
